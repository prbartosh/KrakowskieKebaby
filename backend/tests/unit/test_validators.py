from app.core.validators import validate_email, validate_password

def test_validate_email_valid():
    assert validate_email("test@example.com") is True
    assert validate_email("user.name@domain.co.uk") is True

def test_validate_email_invalid():
    assert validate_email("invalid-email") is False
    assert validate_email("test@domain") is False
    assert validate_email("@domain.com") is False

def test_validate_password_valid():
    # > 12 chars, upper, lower, digit
    assert validate_password("StrongPass1234!") is True

def test_validate_password_invalid_length():
    assert validate_password("Short1!") is False

def test_validate_password_no_upper():
    assert validate_password("weakpassword1234!") is False

def test_validate_password_no_digit():
    assert validate_password("NoDigitsHere!Long") is False
