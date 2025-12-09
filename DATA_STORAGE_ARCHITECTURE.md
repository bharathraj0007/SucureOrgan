# Data Storage Architecture

## Overview
The Online Secure Organ Donation Management System uses a **multi-layer data storage approach** combining Blink SDK's backend database with React state management for optimal performance, security, and user experience.

---

## 1. PRIMARY DATA STORAGE: Blink Database (SQLite Backend)

### Database Provider
- **System**: Blink SDK (@blinkdotnew/sdk v0.18.7+)
- **Type**: SQLite database with server-side encryption
- **Access Method**: Blink SDK's `blink.db` interface
- **Location**: Blink's secure cloud backend
- **Data Persistence**: Permanent storage with automatic backups

### Database Configuration
```typescript
// src/lib/blink.ts
export const blink = createClient({
  projectId: 'online-secure-organ-donation-management-system-87lrtq0t',
  authRequired: false,
  auth: {
    mode: 'headless'  // Custom UI authentication
  }
});
```

### Database Schema (9 Core Tables)

#### 1. **users** (Authentication & User Profiles)
- **Purpose**: Store user accounts, roles, and metadata
- **Key Fields**: 
  - `id`: User identifier (TEXT, PRIMARY KEY)
  - `email`: Unique user email (TEXT, NOT NULL)
  - `password_hash`: Encrypted password
  - `role`: User role (admin | donor | recipient)
  - `display_name`: Full name
  - `metadata`: JSON field for custom data (blood type, preferences)
  - `created_at`, `updated_at`: Timestamps
  - `last_sign_in`: Last authentication timestamp

**Usage in App**: 
- Loaded in `App.tsx` via `blink.auth.onAuthStateChanged()`
- User role determines dashboard routing (donor/recipient/admin)

#### 2. **donors** (Organ Donor Information)
- **Purpose**: Store donor profiles and medical details
- **Key Fields**:
  - `id`: Donor record ID
  - `user_id`: Foreign key to users table
  - `organ_type`: Type of organ to donate (kidney, liver, heart, lung, pancreas, cornea)
  - `blood_type`: Donor's blood type
  - `medical_history`: Text field for medical background
  - `health_status`: Current health (healthy, good, fair)
  - `is_available`: Availability status (0/1, integer)
  - `weight`, `height`: Physical measurements
  - `location`: Geographic location
  - `registration_date`: When donor registered
  - `last_checkup_date`: Most recent medical checkup

**Usage in App**:
- **DonorDashboard.tsx**: Loads via `blink.db.donors.list({ where: { userId } })`
- CRUD operations: Create (first registration), Read (load profile), Update (edit profile)
- Data flows: 
  1. User registers → Donor record created
  2. Admin loads → Donors shown in Admin Dashboard
  3. Matching → Donor info matched with recipients

#### 3. **recipients** (Organ Recipient Information)
- **Purpose**: Store recipient profiles and organ needs
- **Key Fields**:
  - `id`: Recipient record ID
  - `user_id`: Foreign key to users table
  - `organ_needed`: Type of organ needed
  - `blood_type`: Recipient's blood type
  - `urgency_level`: Priority level (critical, high, medium, low)
  - `medical_condition`: Description of medical need
  - `time_on_waitlist`: Days waiting (integer)
  - `match_status`: Current matching status (waiting, matched, completed)
  - `location`: Geographic location
  - `registration_date`: When recipient registered

**Usage in App**:
- **RecipientDashboard.tsx**: Loads via `blink.db.recipients.list({ where: { userId } })`
- CRUD operations: Create, Read, Update
- Data flows:
  1. User registers → Recipient record created
  2. Admin loads → Recipients shown in Admin Dashboard
  3. Matching algorithm → Matches with compatible donors

#### 4. **organ_matches** (Donor-Recipient Pairings)
- **Purpose**: Track potential and completed organ donations
- **Key Fields**:
  - `id`: Match record ID
  - `donor_id`: Foreign key to donors table
  - `recipient_id`: Foreign key to recipients table
  - `organ_type`: Type of organ in match
  - `compatibility_score`: Percentage score (0-100)
  - `match_date`: When match was created
  - `status`: Match status (pending, approved, rejected, completed)
  - `admin_notes`: Notes from admin review

**Usage in App**:
- **AdminDashboard.tsx**: 
  - Displays all matches in "Matches" tab
  - Approve/Reject matches with actions
  - Shows compatibility scores
- **DonorDashboard.tsx** & **RecipientDashboard.tsx**:
  - Load matches via `blink.db.organMatches.list({ where: { donorId } })`
  - Display for messaging between donor and recipient

**Matching Algorithm** (AdminDashboard.tsx):
```typescript
// Automatic matching based on:
1. Organ type compatibility (exact match required)
2. Blood type compatibility (9 blood type rules)
3. Donor availability (is_available = '1')
4. Location proximity (bonus for same location)
5. Urgency level (critical recipients prioritized)
// Result: Compatibility score (70-100 range)
```

#### 5. **messages** (Donor-Recipient Communication)
- **Purpose**: Secure messaging between donors and recipients
- **Key Fields**:
  - `id`: Message ID
  - `match_id`: Foreign key to organ_matches
  - `sender_id`: User sending message
  - `sender_role`: Role of sender (donor, recipient)
  - `message`: Message content (TEXT)
  - `created_at`: Timestamp
  - `is_read`: Read status (0/1)

**Usage in App**:
- **DonorDashboard.tsx** & **RecipientDashboard.tsx**:
  - MessagingPanel displays conversation threads
  - Messages loaded via `blink.db.messages.list({ where: { matchId } })`
  - New messages created via `blink.db.messages.create()`
  - One-to-one communication between paired donor and recipient

#### 6. **notifications** (User Alerts & Updates)
- **Purpose**: Track notifications for users (match found, status updates, etc.)
- **Key Fields**:
  - `id`: Notification ID
  - `user_id`: Target user (foreign key to users)
  - `title`: Notification title
  - `message`: Notification content
  - `type`: Category (match, status, system)
  - `related_id`: Related entity ID (match ID, etc.)
  - `is_read`: Read status (0/1)
  - `created_at`: Timestamp

**Usage in App**:
- **DonorDashboard.tsx** & **RecipientDashboard.tsx**:
  - Shows unread notification count
  - Displays notification list with "Mark as Read" button
  - Loaded via `blink.db.notifications.list({ where: { userId } })`
- **AdminDashboard.tsx**: Creates notifications when matches found
  - Donor notification: "You have been matched with a recipient"
  - Recipient notification: "A compatible donor has been found"

#### 7. **audit_logs** (Admin Action Tracking)
- **Purpose**: Record all admin actions for compliance and audit trails
- **Key Fields**:
  - `id`: Log ID
  - `user_id`: Admin who performed action
  - `action`: Type of action (approve_match, reject_match, etc.)
  - `entity_type`: What was modified (organ_match, donor, recipient)
  - `entity_id`: ID of modified entity
  - `timestamp`: When action occurred
  - `details`: JSON details of the action

**Usage in App**:
- **AdminDashboard.tsx**: 
  - Logged when admin approves match: `action: 'approve_match'`
  - Logged when admin rejects match: `action: 'reject_match'`
  - Created via `blink.db.auditLogs.create()`

#### 8. **email_verification_tokens** (Email Verification)
- **Purpose**: Track email verification tokens for new accounts
- **Key Fields**:
  - `id`: Token ID
  - `user_id`: Foreign key to users
  - `token_hash`: Hashed token
  - `lookup_hash`: Lookup hash for retrieval
  - `expires_at`: Expiration timestamp
  - `created_at`: Creation timestamp

**Usage**: 
- Managed by Blink SDK authentication system
- Not directly accessed in app code

#### 9. **password_reset_tokens** & **magic_link_tokens**
- **Purpose**: Track password reset and magic link tokens
- Similar structure to email_verification_tokens
- Managed by Blink SDK authentication system

---

## 2. SECONDARY DATA STORAGE: React Component State

### State Management Approach
Data is loaded from Blink database into React state for UI responsiveness and user experience.

### State Storage Patterns

#### A. **User Authentication State**
**Location**: `src/App.tsx`
```typescript
const [user, setUser] = useState<User | null>(null);  // Current logged-in user
const [authDialogOpen, setAuthDialogOpen] = useState(false);  // Auth modal state
const [showDashboard, setShowDashboard] = useState(false);  // Dashboard visibility

// Auto-synced with Blink backend via:
blink.auth.onAuthStateChanged(async (state) => {
  // Listen to auth changes and update state
  if (state.user) {
    // Fetch user data from blink.auth and set state
    setUser(userData);
  }
});
```

#### B. **Donor Profile State**
**Location**: `src/components/DonorDashboard.tsx`
```typescript
const [donor, setDonor] = useState<Donor | null>(null);          // Donor profile
const [matches, setMatches] = useState<Match[]>([]);             // Active matches
const [notifications, setNotifications] = useState<Notification[]>([]);
const [messages, setMessages] = useState<Message[]>([]);         // Chat messages
const [formData, setFormData] = useState({                        // Form inputs
  organType: '',
  bloodType: '',
  medicalHistory: '',
  location: '',
  weight: '',
  height: '',
  healthStatus: 'healthy'
});

// Data loading from Blink DB:
const loadDonorProfile = async () => {
  const donors = await blink.db.donors.list({ where: { userId: user.id } });
  setDonor(donors[0]);  // Store in state
  // Also load matches, notifications, etc.
};
```

#### C. **Recipient Profile State**
**Location**: `src/components/RecipientDashboard.tsx`
```typescript
const [recipient, setRecipient] = useState<Recipient | null>(null);
const [matches, setMatches] = useState<OrganMatch[]>([]);
const [notifications, setNotifications] = useState<Notification[]>([]);
const [messages, setMessages] = useState<Message[]>([]);
const [formData, setFormData] = useState({
  organNeeded: '',
  bloodType: '',
  urgencyLevel: 'medium',
  medicalCondition: '',
  location: ''
});

// Data loading from Blink DB:
const loadRecipientProfile = async () => {
  const recipients = await blink.db.recipients.list({ where: { userId: user.id } });
  setRecipient(recipients[0]);  // Store in state
};
```

#### D. **Admin Dashboard State**
**Location**: `src/components/AdminDashboard.tsx`
```typescript
const [donors, setDonors] = useState<Donor[]>([]);           // All donors
const [recipients, setRecipients] = useState<Recipient[]>([]);  // All recipients
const [matches, setMatches] = useState<OrganMatch[]>([]);    // All matches
const [loading, setLoading] = useState(true);

// Data loading from Blink DB:
const loadData = async () => {
  const [donorsData, recipientsData, matchesData] = await Promise.all([
    blink.db.donors.list(),
    blink.db.recipients.list(),
    blink.db.organMatches.list()
  ]);
  setDonors(donorsData);
  setRecipients(recipientsData);
  setMatches(matchesData);
};
```

---

## 3. DATA FLOW ARCHITECTURE

### Complete Data Lifecycle

```
┌─────────────────────────────────────────────────────────────────┐
│                    DATA FLOW DIAGRAM                              │
└─────────────────────────────────────────────────────────────────┘

1. USER REGISTRATION & LOGIN
   ├── User enters email/password
   ├── → Blink Auth API validates
   ├── → Stores in users table + auth system
   └── → App.tsx receives auth state → Updates React state

2. DONOR REGISTRATION
   ├── Donor fills profile form
   ├── → Form data stored in React state (formData)
   ├── → User clicks "Save" → blink.db.donors.create()
   ├── → Data persisted to Blink DB (donors table)
   └── → Component reloads data → Updates React state

3. ORGAN MATCHING (Admin Action)
   ├── Admin clicks "Run Matching Algorithm"
   ├── → Loads all donors/recipients from Blink DB
   ├── → Algorithm calculates compatibility scores
   ├── → Creates matches in organ_matches table
   ├── → Creates notifications for both parties
   └── → UI refreshes → Shows new matches

4. DONOR-RECIPIENT MESSAGING
   ├── Donor/Recipient opens match conversation
   ├── → Loads previous messages: blink.db.messages.list()
   ├── → Messages displayed in React state
   ├── → User types message → Stored in React state input field
   ├── → User clicks Send → blink.db.messages.create()
   ├── → Message saved to Blink DB
   └── → UI refreshes → Shows new message

5. ADMIN ACTIONS
   ├── Admin approves/rejects match
   ├── → Updates organ_matches table (status change)
   ├── → Creates audit_logs entry
   └── → UI refreshes → Shows updated status
```

### Data Synchronization Pattern

```typescript
// Standard pattern used throughout app:

// 1. LOAD: Fetch from Blink DB → Store in React State
const loadData = async () => {
  try {
    const data = await blink.db.tableName.list({ where: { userId } });
    setState(data);  // React state updated
  } catch (error) {
    console.error('Error:', error);
  }
};

// 2. EDIT: Update React State → Save to Blink DB → Reload
const handleSave = async () => {
  try {
    await blink.db.tableName.update(id, formData);  // Persisted to DB
    toast.success('Saved!');
    loadData();  // Reload from DB to ensure sync
  } catch (error) {
    toast.error('Failed to save');
  }
};

// 3. DELETE: Remove from Blink DB → Reload State
const handleDelete = async (id) => {
  try {
    await blink.db.tableName.delete(id);  // Removed from DB
    loadData();  // Reload from DB
  } catch (error) {
    toast.error('Failed to delete');
  }
};
```

---

## 4. DATA SECURITY & PRIVACY

### Encryption
- **Backend**: All data in Blink database encrypted at rest
- **Transit**: HTTPS/TLS encryption for all API calls
- **Authentication**: JWT tokens stored in localStorage by Blink SDK

### Access Control
- **Users**: Can only see their own donor/recipient profile
- **Admins**: Can view all donors, recipients, and matches
- **Messages**: Only donor and recipient in a match can see their conversation

### Privacy Controls
- Metadata fields store sensitive info (blood type, medical history)
- Audit logs track admin actions for compliance
- User data can be deleted (see `src/lib/adminDataManagement.ts`)

### Data Deletion
```typescript
// CASCADE-safe deletion order (in adminDataManagement.ts):
1. audit_logs (user_id reference)
2. organ_matches (donor_id, recipient_id references)
3. donors (user_id reference)
4. recipients (user_id reference)
5. email_verification_tokens (user_id reference)
6. password_reset_tokens (user_id reference)
7. magic_link_tokens (email reference)
8. users (primary records)
```

---

## 5. DATA PERSISTENCE & BACKUP

### Blink Database Guarantees
- ✅ **Persistent Storage**: Data automatically saved to SQLite backend
- ✅ **Automatic Backups**: Daily backups managed by Blink platform
- ✅ **Redundancy**: Multiple copies across secure data centers
- ✅ **Zero Data Loss**: No dependency on client-side storage
- ✅ **ACID Compliance**: Transactions guaranteed

### No Client-Side Storage
- ❌ **NO localStorage**: User data never stored in browser
- ❌ **NO sessionStorage**: Temporary data only in React state
- ❌ **NO IndexedDB**: Browser database not used

### State Persistence Only During Session
- React state is **ephemeral** (lost on page refresh)
- Always reload from Blink DB after refresh
- Example: User navigates to DonorDashboard → `useEffect` calls `loadDonorProfile()` → Fresh data loaded

---

## 6. KEY CHARACTERISTICS

| Aspect | Details |
|--------|---------|
| **Primary Storage** | Blink Database (SQLite backend) |
| **Secondary Storage** | React Component State (ephemeral) |
| **Persistence** | Yes (Blink DB) |
| **Real-time Updates** | Partial (requires manual reload) |
| **Encryption** | Yes (at rest and in transit) |
| **Access Control** | Role-based (admin, donor, recipient) |
| **Backup** | Automatic (Blink platform) |
| **Data Sync** | Component loads DB → Updates state on user actions |

| **Message History** | Persisted in messages table |
| **Notifications** | Persisted in notifications table |

---

## 7. COMPONENT DATA DEPENDENCIES

```
App.tsx (Root)
├── Queries: blink.auth.onAuthStateChanged() → users table
├── Stores: [user, authDialogOpen, showDashboard]
└── Routes to:
    ├── LandingPage (no DB queries)
    ├── DonorDashboard
    │   ├── Queries: blink.db.donors.list()
    │   ├── Queries: blink.db.organMatches.list()
    │   ├── Queries: blink.db.notifications.list()
    │   ├── Queries: blink.db.messages.list()
    │   ├── Stores: [donor, matches, notifications, messages, formData]
    │   └── Actions: CREATE/UPDATE donor, CREATE message
    │
    ├── RecipientDashboard
    │   ├── Queries: blink.db.recipients.list()
    │   ├── Queries: blink.db.organMatches.list()
    │   ├── Queries: blink.db.notifications.list()
    │   ├── Queries: blink.db.messages.list()
    │   ├── Stores: [recipient, matches, notifications, messages, formData]
    │   └── Actions: CREATE/UPDATE recipient, CREATE message
    │
    ├── AdminDashboard
    │   ├── Queries: blink.db.donors.list()
    │   ├── Queries: blink.db.recipients.list()
    │   ├── Queries: blink.db.organMatches.list()
    │   ├── Queries: blink.db.notifications.list() [on match create]
    │   ├── Queries: blink.db.auditLogs.create() [on action]
    │   ├── Stores: [donors, recipients, matches, loading]
    │   └── Actions: CREATE matches, CREATE/UPDATE notifications, CREATE audit logs
    │

```

---

## 8. SUMMARY

The app uses a **database-centric architecture** where:

1. **Blink Database (SQLite)** is the source of truth for all persistent data
2. **React State** is a temporary cache loaded from Blink DB
3. **Data Flow**: User Action → Update State → Save to DB → Reload State
4. **No Client-side Storage**: All important data lives on secure Blink backend
5. **Security**: Encryption, role-based access, audit logging

This ensures data integrity, security, compliance, and disaster recovery.
