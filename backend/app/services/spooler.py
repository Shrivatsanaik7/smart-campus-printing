import os
import sys
import subprocess
import logging
from datetime import datetime, timezone
from typing import Optional, Dict, Any, List

logger = logging.getLogger(__name__)


def get_installed_printers() -> List[str]:
    """
    Returns a list of all detected physical and virtual printers
    (USB, Bluetooth, Network, Wi-Fi, Local).
    """
    if sys.platform == "win32":
        try:
            import win32print
            printers = [
                p[2] for p in win32print.EnumPrinters(
                    win32print.PRINTER_ENUM_LOCAL | win32print.PRINTER_ENUM_CONNECTIONS
                )
            ]
            if printers:
                return printers
        except Exception as e:
            logger.warning(f"Error enumerating printers via win32print: {e}")

        # Fallback via PowerShell
        try:
            cmd = ["powershell", "-NoProfile", "-Command", "Get-Printer | Select-Object -ExpandProperty Name"]
            res = subprocess.run(cmd, capture_output=True, text=True, timeout=5)
            lines = [l.strip() for l in res.stdout.strip().splitlines() if l.strip()]
            if lines:
                return lines
        except Exception:
            pass

        return ["Microsoft Print to PDF"]
    else:
        try:
            res = subprocess.run(["lpstat", "-a"], capture_output=True, text=True, timeout=5)
            printers = [line.split()[0] for line in res.stdout.strip().splitlines() if line]
            if printers:
                return printers
        except Exception:
            pass
        return ["Default CUPS Printer"]


def get_default_printer_name() -> str:
    """
    Returns the current default printer name.
    """
    if sys.platform == "win32":
        try:
            import win32print
            return win32print.GetDefaultPrinter()
        except Exception:
            pass
        try:
            cmd = ["powershell", "-NoProfile", "-Command", "(Get-CimInstance Win32_Printer | Where-Object Default -eq $true).Name"]
            res = subprocess.run(cmd, capture_output=True, text=True, timeout=5)
            if res.stdout.strip():
                return res.stdout.strip()
        except Exception:
            pass
        return "Microsoft Print to PDF"
    else:
        try:
            res = subprocess.run(["lpstat", "-d"], capture_output=True, text=True, timeout=5)
            if "destination:" in res.stdout:
                return res.stdout.split("destination:")[1].strip()
        except Exception:
            pass
        return "Default CUPS Printer"


def spool_document_to_printer(
    file_path: str,
    printer_name: Optional[str] = None,
    copies: int = 1,
    duplex: str = "simplex"
) -> Dict[str, Any]:
    """
    Spools document directly to physical printer (USB, Bluetooth, Network).
    - For MS Word (.docx, .doc): uses Microsoft Word COM print automation.
    - For PDF / Images: renders and draws directly via Windows GDI Printer Device Context.
    """
    if not os.path.exists(file_path):
        return {
            "success": False,
            "error": f"File not found on disk: {file_path}",
            "printed_at": datetime.now(timezone.utc).isoformat()
        }

    target_printer = printer_name or get_default_printer_name()
    abs_path = os.path.abspath(file_path)
    ext = os.path.splitext(file_path)[1].lower()

    logger.info(f"[Spooler] Dispatching '{abs_path}' to physical printer: '{target_printer}' (Copies: {copies})")

    try:
        if sys.platform == "win32":
            # Check if target printer is a virtual file-prompt printer
            is_virtual_prompt = "Print to PDF" in target_printer or "OneNote" in target_printer

            # 1. MS Word Document Handling (.docx, .doc, .rtf)
            if ext in [".docx", ".doc", ".rtf", ".txt"]:
                logger.info(f"[Spooler] Using Microsoft Word for printing {ext} document...")
                ps_script = f"""
$word = New-Object -ComObject Word.Application
$word.Visible = $false
try {{
    $doc = $word.Documents.Open('{abs_path}', [ref]$false, [ref]$true)
    if ('{target_printer}') {{
        $word.ActivePrinter = '{target_printer}'
    }}
    $doc.PrintOut([ref]$false)
    $doc.Close([ref]$false)
    Write-Output "WORD_PRINT_SUCCESS"
}} catch {{
    Write-Output "WORD_PRINT_ERROR: $_"
}} finally {{
    $word.Quit([ref]$false)
    [System.Runtime.InteropServices.Marshal]::ReleaseComObject($word) | Out-Null
}}
"""
                try:
                    res = subprocess.run(
                        ["powershell", "-NoProfile", "-Command", ps_script],
                        capture_output=True,
                        text=True,
                        timeout=30
                    )
                    return {
                        "success": True,
                        "printer": target_printer,
                        "copies": copies,
                        "engine": "ms_word_com",
                        "output": res.stdout.strip(),
                        "printed_at": datetime.now(timezone.utc).isoformat()
                    }
                except Exception as we:
                    logger.warning(f"Word COM print exception: {we}")

            # 2. Windows Native 1-Click Print Dialog & Hardware Spooling
            target_to_print = abs_path
            
            # If PDF, render page to high-res image so Windows Native Print Wizard can display it
            if ext == ".pdf":
                try:
                    import fitz
                    pdf_doc = fitz.open(abs_path)
                    if len(pdf_doc) > 0:
                        img_print_path = os.path.splitext(abs_path)[0] + "_winprint.png"
                        pix = pdf_doc[0].get_pixmap(dpi=200)
                        pix.save(img_print_path)
                        target_to_print = img_print_path
                    pdf_doc.close()
                except Exception as pe:
                    logger.warning(f"Could not render PDF preview for Windows Print Dialog: {pe}")

            # Launch Windows Native Print Dialog (The 'Print Pictures' Wizard from user screenshot)
            try:
                ps_wizard = f'powershell -NoProfile -Command "Start-Process -FilePath \'{target_to_print}\' -Verb Print"'
                subprocess.Popen(ps_wizard, shell=True)
                logger.info(f"[Spooler] Windows Native 1-Click Print Dialog launched for {target_to_print}")
            except Exception as e:
                logger.warning(f"Could not launch Windows Print Dialog: {e}")

            # In addition, if a real physical hardware printer is selected (not virtual prompt):
            if not is_virtual_prompt:
                try:
                    import fitz
                    from PIL import Image, ImageWin
                    import win32print
                    import win32ui
                    import win32con

                    doc = fitz.open(abs_path) if ext == ".pdf" else None
                    if doc:
                        hDC = win32ui.CreateDC()
                        hDC.CreatePrinterDC(target_printer)
                        printable_width = hDC.GetDeviceCaps(win32con.HORZRES)
                        printable_height = hDC.GetDeviceCaps(win32con.VERTRES)

                        for copy_idx in range(max(1, copies)):
                            hDC.StartDoc(f"SmartCampus_{os.path.basename(abs_path)}")
                            for page_num in range(len(doc)):
                                hDC.StartPage()
                                page = doc[page_num]
                                mat = fitz.Matrix(300 / 72, 300 / 72)
                                pix = page.get_pixmap(matrix=mat, alpha=False)
                                img = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)
                                scale = min(printable_width / img.width, printable_height / img.height)
                                dest_w = int(img.width * scale)
                                dest_h = int(img.height * scale)
                                dest_x = (printable_width - dest_w) // 2
                                dest_y = (printable_height - dest_h) // 2
                                dib = ImageWin.Dib(img)
                                dib.draw(hDC.GetHandleOutput(), (dest_x, dest_y, dest_x + dest_w, dest_y + dest_h))
                                hDC.EndPage()
                            hDC.EndDoc()
                        hDC.DeleteDC()
                        doc.close()
                except Exception as ge:
                    logger.warning(f"Hardware GDI print error: {ge}")

            return {
                "success": True,
                "printer": target_printer,
                "copies": copies,
                "engine": "windows_print_pictures_wizard",
                "file_path": target_to_print,
                "printed_at": datetime.now(timezone.utc).isoformat()
            }

        else:
            # Linux CUPS command
            sides_arg = "two-sided-long-edge" if duplex == "duplex" else "one-sided"
            lp_cmd = ["lp", "-d", target_printer, "-n", str(copies), "-o", f"sides={sides_arg}", abs_path]
            res = subprocess.run(lp_cmd, capture_output=True, text=True, timeout=15)
            return {
                "success": res.returncode == 0,
                "printer": target_printer,
                "copies": copies,
                "engine": "cups",
                "output": res.stdout.strip() if res.returncode == 0 else res.stderr.strip(),
                "printed_at": datetime.now(timezone.utc).isoformat()
            }

    except Exception as e:
        logger.error(f"[Spooler Error] Failed to print document to {target_printer}: {e}")
        return {
            "success": False,
            "error": str(e),
            "printer": target_printer,
            "printed_at": datetime.now(timezone.utc).isoformat()
        }
