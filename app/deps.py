import json
import os
from dotenv import load_dotenv
load_dotenv()

import firebase_admin
from firebase_admin import auth, credentials
from fastapi import Header, HTTPException
from pymongo import MongoClient

raw = os.environ.get("FIREBASE_CREDENTIALS_JSON")
cred = (credentials.Certificate(json.loads(raw)) if raw
        else credentials.Certificate(os.environ["GOOGLE_APPLICATION_CREDENTIALS"]))
firebase_admin.initialize_app(cred)

client = MongoClient(os.environ["MONGO_URI"])
db = client["sellwise"]


def current_user(authorization: str = Header(...)):
    try:
        return auth.verify_id_token(authorization.removeprefix("Bearer "), clock_skew_seconds=10)
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token")