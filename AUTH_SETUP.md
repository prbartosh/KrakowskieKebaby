# Authentication Setup - Backend Analysis & Frontend Integration

## Backend Architecture Overview

### User Model
Located in `backend/app/models/User_Model.py`:
- **Fields**:
  - `id` (UUID): Primary key
  - `username` (CharField): Username
  - `hashed_password` (CharField): Password stored with `pwdlib` hashing
  - `email` (CharField): User email
  - `profile_picture_URL` (CharField, nullable)
  - `honor_points` (IntField): User ranking points
  - `rank` (CharEnumField): User rank badge (from NEW to MASTER-OF-KEBABS)
  - `created` (DatetimeField): Account creation timestamp
  - `role` (ForeignKey): User role relationship

### Authentication Endpoints

#### 1. **User Registration**
- **Endpoint**: `POST /users/create`
- **Location**: `backend/app/api/endpoints/users.py`
- **Request Body**:
  ```json
  {
    "username": "string",
    "email": "string",
    "hashed_password": "string"  // Plain password - hashed by backend
  }
  ```
- **Response**: User object with ID and details
- **Security**: Password automatically hashed using `pwdlib.PasswordHash.recommended()`

#### 2. **User Login**
- **Endpoint**: `POST /token`
- **Location**: `backend/app/main.py`
- **Request**: OAuth2PasswordRequestForm (form data)
  - `username`: string
  - `password`: string
- **Response**: 
  ```json
  {
    "access_token": "string",  // Token format: `{username}token`
    "token_type": "bearer"
  }
  ```
- **Current Implementation**: Basic token generation (needs enhancement for production)

### Password Hashing
- **Library**: `pwdlib` 
- **Hash Method**: `PasswordHash.recommended()`
- **Verification**: Built-in `verify()` method to check passwords

### Database
- **Type**: PostgreSQL
- **ORM**: Tortoise ORM
- **Config**: `backend/app/core/config.py` (uses environment variables)

---

## Frontend Implementation

### New Files Created

#### 1. **AuthContext** (`frontend/context/AuthContext.js`)
Global state management for authentication:
- Stores user token and user data
- Provides `sign_in`, `sign_up`, `sign_out` functions
- Uses `AsyncStorage` to persist token across app restarts
- Includes loading state during token restoration

**Usage**:
```javascript
const { state, sign_in, sign_up, sign_out } = useAuth();
```

#### 2. **API Service** (`frontend/services/api.js`)
Centralized API communication:
- `authAPI.register()` - Register new user
- `authAPI.login()` - Login user
- Restaurant, Review, Favorite, Filter endpoints prepared

**Configuration**: Update `BASE_URL` with your backend address

#### 3. **Login Screen** (`frontend/screens/LoginScreen.js`)
Features:
- Username and password inputs with validation
- Show/hide password toggle
- Loading state during login
- Error message display
- Link to registration
- Polish language support

#### 4. **Register Screen** (`frontend/screens/RegisterScreen.js`)
Features:
- Username, email, password, confirm password inputs
- Client-side validation:
  - Username min 3 characters
  - Email format validation
  - Password min 6 characters
  - Password confirmation match
- Loading state during registration
- Link back to login
- Polish language support

#### 5. **Updated App.js**
Navigation structure:
```
AuthProvider
  └── RootNavigator
      ├── AuthStackComponent (Login/Register) - if not authenticated
      └── AppStack (Home with tabs + Details) - if authenticated
```

---

## How to Connect Frontend to Backend

### Step 1: Update API Base URL
Edit `frontend/services/api.js`:
```javascript
const BASE_URL = 'http://your-backend-url'; // e.g., http://localhost:8000
```

### Step 2: Uncomment API Calls
In `frontend/screens/LoginScreen.js`:
```javascript
// Uncomment these lines in handleLogin()
const response = await fetch('http://your-backend-url/token', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    username: username,
    password: password,
  }),
});
```

In `frontend/screens/RegisterScreen.js`:
```javascript
// Uncomment these lines in handleRegister()
const response = await fetch('http://your-backend-url/users/create', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    username: formData.username,
    email: formData.email,
    hashed_password: formData.password,
  }),
});
```

### Step 3: Install Async Storage
```bash
npm install @react-native-async-storage/async-storage
```

### Step 4: Test the Flow
1. Launch the app - you'll see Login screen
2. Click "Zarejestruj się" to register a new account
3. Fill in credentials and register
4. Login with the registered account
5. Token is stored and persists across app restarts

---

## Backend Improvements Needed

### Current Issues (for future enhancement)
1. **Token Implementation**: Currently returns `{username}token` - should use JWT
2. **Login Endpoint**: Uses OAuth2PasswordRequestForm but doesn't validate password
3. **Error Handling**: Minimal error responses
4. **CORS**: May need configuration for mobile/web clients
5. **Token Expiration**: No expiration mechanism
6. **Refresh Tokens**: Not implemented

### Recommended Future Enhancements
```python
# Suggested improvements:
1. Use JWT tokens with expiration
2. Add password verification in login endpoint
3. Add user role/permission checks
4. Implement token refresh mechanism
5. Add rate limiting for auth endpoints
6. Add email verification for registration
```

---

## Authentication Flow

```
User App Flow:
┌─────────────┐
│   Launch    │
│   App       │
└──────┬──────┘
       │
       ▼
┌─────────────────┐      No Token       ┌───────────────┐
│ Check for Token │────────────────────▶│  Auth Stack   │
│ in AsyncStorage │                     │(Login/Register)│
└────────┬────────┘                     └───────┬───────┘
         │                                      │
         │ Token Found                          │ User Submits
         │                                      │
         ▼                                      ▼
    ┌─────────────┐              ┌──────────────────────┐
    │  App Stack  │              │ Send Credentials to  │
    │  (Home Tabs)│◀─────────────│  Backend (/users/create)
    │+ Details    │   Token      │  or /token           │
    └─────────────┘   Received   └──────────────────────┘
```

---

## Security Notes

1. **Token Storage**: Currently stored in AsyncStorage (sufficient for MVP, consider SecureStore for production)
2. **Password Transmission**: Always use HTTPS in production
3. **Backend Validation**: Ensure server-side validation of all inputs
4. **CORS**: Configure allowed origins in FastAPI

---

## Testing

### Manual Testing Checklist
- [ ] Register with valid credentials
- [ ] Register with invalid email format
- [ ] Register with short password
- [ ] Register with non-matching passwords
- [ ] Login with correct credentials
- [ ] Login with wrong credentials
- [ ] Logout and verify redirect to login
- [ ] Close and reopen app - token persists
- [ ] Clear storage and verify redirect to login
