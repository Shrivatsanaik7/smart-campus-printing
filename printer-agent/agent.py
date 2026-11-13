"""
Smart Campus Printing - Autonomous Python Desktop Agent
Runs in the background on the shop computer.
Listens for paid print jobs and automatically spools them to physical printers with ZERO clicks.
"""

import os
import sys
import time
import json
import logging
import urllib.request
import urllib.error
import subprocess
from datetime import datetime

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    datefmt="%H:%M:%S"
)
logger = logging.getLogger("PrintAgent")

# Configuration
BACKEND_URL = os.environ.get("BACKEND_URL", "http://127.0.0.1:8000/api/v1")
OPERATOR_EMAIL = os.environ.get("OPERATOR_EMAIL", "operator@campusprint.edu")
OPERATOR_PASSWORD = os.environ.get("OPERATOR_PASSWORD", "OperatorPassword123!")
POLL_INTERVAL_SECONDS = 3
SPOOL_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "spool_cache")
PROCESSED_JOBS_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "processed_jobs.json")

os.makedirs(SPOOL_DIR, exist_ok=True)


def load_processed_jobs() -> set:
    if os.path.exists(PROCESSED_JOBS_FILE):
        try:
            with open(PROCESSED_JOBS_FILE, "r") as f:
                return set(json.load(f))
        except Exception:
            return set()
    return set()


def save_processed_job(job_id: str):
    processed = load_processed_jobs()
    processed.add(job_id)
    with open(PROCESSED_JOBS_FILE, "w") as f:
        json.dump(list(processed), f)


def get_auth_token() -> str:
    """Authenticates operator and retrieves JWT bearer token."""
    login_url = f"{BACKEND_URL}/auth/login"
    login_data = json.dumps({
        "email": OPERATOR_EMAIL,
        "password": OPERATOR_PASSWORD
    }).encode("utf-8")

    req = urllib.request.Request(
        login_url,
        data=login_data,
        headers={"Content-Type": "application/json"}
    )
    with urllib.request.urlopen(req, timeout=10) as resp:
        data = json.loads(resp.read().decode())
        return data["access_token"]


def print_file_to_default_printer(file_path: str):
    """Sends file to physical printer spooler without dialogs."""
    abs_path = os.path.abspath(file_path)
    if sys.platform == "win32":
        try:
            os.startfile(abs_path, "print")
        except Exception as e:
            logger.warning(f"os.startfile print verb notice: {e}. Trying PowerShell spooler...")
            cmd = f'powershell -NoProfile -Command "Start-Process -FilePath \'{abs_path}\' -Verb Print"'
            subprocess.run(cmd, shell=True, timeout=10)
    else:
        subprocess.run(["lp", abs_path], timeout=10)


def main():
    logger.info("==================================================")
    logger.info("  Smart Campus Printing - Autonomous Desktop Agent")
    logger.info("==================================================")
    logger.info(f"Connecting to Backend: {BACKEND_URL}")
    logger.info(f"Operator Account: {OPERATOR_EMAIL}")

    # Authenticate
    token = None
    while not token:
        try:
            token = get_auth_token()
            logger.info("✓ Authentication successful. Agent linked to Print Shop!")
        except Exception as e:
            logger.error(f"Cannot connect to backend: {e}. Retrying in 5s...")
            time.sleep(5)

    processed_jobs = load_processed_jobs()
    logger.info(f"✓ Autonomous mode ACTIVE. Zero manual clicks required.")
    logger.info(f"✓ Listening for incoming paid student print jobs...\n")

    while True:
        try:
            req = urllib.request.Request(
                f"{BACKEND_URL}/orders/queue",
                headers={"Authorization": f"Bearer {token}"}
            )
            with urllib.request.urlopen(req, timeout=10) as resp:
                orders = json.loads(resp.read().decode())

            for order in orders:
                order_id = order.get("id")
                status = order.get("status")
                order_number = order.get("order_number")

                if status == "queued" and order_id not in processed_jobs:
                    student_name = order.get("student_name", "Student")
                    items = order.get("items", [])
                    if not items:
                        continue

                    doc_name = items[0].get("original_name", "Document")
                    doc_id = items[0].get("document_id")

                    logger.info(f"⚡ [NEW PAID JOB] Order #{order_number} from {student_name} ('{doc_name}')")

                    # Download document
                    download_url = f"{BACKEND_URL}/documents/{doc_id}/view?token={token}"
                    local_filename = os.path.join(SPOOL_DIR, f"{order_number}_{doc_name}")
                    
                    try:
                        urllib.request.urlretrieve(download_url, local_filename)
                        logger.info(f"  -> File downloaded to spool cache: {local_filename}")

                        # Trigger physical print
                        logger.info(f"  -> Spooling directly to physical printer...")
                        print_file_to_default_printer(local_filename)

                        # Notify backend that document has been automatically printed
                        auto_req = urllib.request.Request(
                            f"{BACKEND_URL}/orders/{order_id}/auto-print",
                            data=b"{}",
                            headers={
                                "Authorization": f"Bearer {token}",
                                "Content-Type": "application/json"
                            }
                        )
                        urllib.request.urlopen(auto_req, timeout=10)

                        save_processed_job(order_id)
                        processed_jobs.add(order_id)

                        logger.info(f"  -> [PRINTED & READY] Order #{order_number} printed successfully! Pickup OTP: {order.get('pickup_otp')}\n")

                    except Exception as err:
                        logger.error(f"  -> Failed to print order {order_number}: {err}")

        except urllib.error.HTTPError as he:
            if he.code == 401:
                logger.warning("Token expired. Refreshing auth token...")
                try:
                    token = get_auth_token()
                except Exception:
                    time.sleep(3)
        except Exception as e:
            logger.debug(f"Queue poll error: {e}")

        time.sleep(POLL_INTERVAL_SECONDS)


if __name__ == "__main__":
    main()
