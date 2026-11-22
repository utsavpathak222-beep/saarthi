"""Autofill must never fill OTP, captcha, PIN, payment or declaration fields. Run: python -m pytest tests/test_sensitive.py"""
import pytest

import forms


class F:
    def __init__(self, label, name="", placeholder=""):
        self.label, self.name, self.placeholder = label, name, placeholder


SENSITIVE = ["Mobile OTP", "Enter Mobile OTP", "Email OTP", "Verification code", "Enter the characters shown",
             "Security PIN", "Transaction PIN", "I confirm the information is correct", "Enter Aadhaar", "Captcha",
             "Password", "I hereby declare", "Card number", "UPI ID"]
SAFE = ["Mobile No. (OTP will be sent)", "Mobile Number", "Email Address", "Candidate Name", "Date of Birth",
        "PIN Code", "Pincode", "Father Name", "Email ID (verification link will be sent)", "Opinion", "Topic"]


@pytest.mark.parametrize("label", SENSITIVE)
def test_sensitive_is_skipped(label):
    assert forms._is_sensitive(F(label))


@pytest.mark.parametrize("label", SAFE)
def test_normal_field_is_filled(label):
    assert not forms._is_sensitive(F(label))
