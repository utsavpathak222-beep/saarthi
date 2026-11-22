"""Ingest notification PDFs that official sites block from the server (downloaded in a browser instead).
Usage: python ingest_local.py <exam_id> <body> <session> <pdf> [<pdf> ...]
       python ingest_local.py --schema-only <exam_id> [...]
Uploads each PDF to the docs bucket, extracts and page-verifies the rules, then extracts the form schema."""
import os
import sys

from google.cloud import storage

from forms import extract_form_schema
from ingest import ingest_exam
from run_ingest import PROJECT_ID, get_body_folder, upload_to_gcs


def main(argv):
    if argv[0] == "--schema-only":
        for exam_id in argv[1:]:
            s = extract_form_schema(exam_id)
            print(f"{exam_id}: form schema {s.get('verified_count')}/{s.get('total')} verified")
        return
    exam_id, body, session, pdfs = argv[0], argv[1], argv[2], argv[3:]
    sc = storage.Client(project=PROJECT_ID)
    uris = []
    for p in pdfs:
        with open(p, "rb") as f:
            data = f.read()
        if not data.startswith(b"%PDF"):
            raise SystemExit(f"{p} is not a PDF")
        uris.append(upload_to_gcs(storage_client=sc, pdf_bytes=data, body_folder=get_body_folder(exam_id, body),
                                  exam_id=exam_id, filename=os.path.basename(p)))
    res = ingest_exam(exam_id=exam_id, body=body, session=session, gcs_paths=uris)
    print(f"{exam_id}: rules {res.get('verified_count')}/{res.get('total_rules')} verified, v{res.get('version')}")
    s = extract_form_schema(exam_id)
    print(f"{exam_id}: form schema {s.get('verified_count')}/{s.get('total')} verified")


if __name__ == "__main__":
    main(sys.argv[1:])
