import re

def validate_email(email: str) -> bool:
    email_regex = r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
    return re.match(email_regex, email) is not None    

def validate_password(password: str) -> bool:
    # 12 znaków minimum
    if len(password) < 12:
        return False
    # zawiera wielką literę
    if not any(char.isupper() for char in password):
        return False
    # zawiera małą literę
    if not any(char.islower() for char in password):
        return False
    # zawiera cyfry
    if not any(char.isdigit() for char in password):
        return False
    
    return True
