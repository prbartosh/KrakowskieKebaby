from app.core.security import verify_password, get_password_hash

def test_password_hashing():
    password = "secret_password"
    hashed = get_password_hash(password)
    
    assert verify_password(password, hashed) is True
    assert verify_password("wrong_password", hashed) is False

def test_hash_is_not_plaintext():
    password = "secret_password"
    hashed = get_password_hash(password)
    
    assert hashed != password
    assert "secret_password" not in hashed

def test_random_salt():
    # Hashing the same password twice should produce different hashes
    # due to automatic salting
    password = "same_password"
    hash1 = get_password_hash(password)
    hash2 = get_password_hash(password)
    
    assert hash1 != hash2
    assert verify_password(password, hash1) is True
    assert verify_password(password, hash2) is True
