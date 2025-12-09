# Complete System Flow Chart
## Organ Donation Management System

This document provides a detailed visual flow chart of all processes in the Organ Donation Management System.

---

## Table of Contents

1. [System Architecture Overview](#1-system-architecture-overview)
2. [User Authentication Flow](#2-user-authentication-flow)
3. [Admin Registration with Passcode](#3-admin-registration-with-passcode)
4. [Donor Registration & Dashboard Flow](#4-donor-registration--dashboard-flow)
5. [Recipient Registration & Dashboard Flow](#5-recipient-registration--dashboard-flow)
6. [Admin Dashboard & Matching Algorithm](#6-admin-dashboard--matching-algorithm)
7. [Organ Matching Algorithm Flow](#7-organ-matching-algorithm-flow)
8. [Messaging System Flow](#8-messaging-system-flow)
9. [Notification System Flow](#9-notification-system-flow)
10. [Data Storage Architecture](#10-data-storage-architecture)

---

## 1. System Architecture Overview

```mermaid
graph TB
    A[User Visits App] --> B{User Authenticated?}
    B -->|No| C[Landing Page]
    B -->|Yes| D{Check User Role}
    
    C --> E[Sign In/Sign Up]
    E --> F[Authentication Dialog]
    F --> G{Registration or Login?}
    
    G -->|Sign Up| H{Select Role}
    H -->|Donor| I[Register as Donor]
    H -->|Recipient| J[Register as Recipient]
    H -->|Admin| K[Admin Passcode Required]
    
    K -->|Valid 12-digit Code| L[Create Admin Account]
    K -->|Invalid Code| M[Show Error]
    
    I --> D
    J --> D
    L --> N[Admin Passcode Gate]
    
    N -->|Valid| O[Admin Dashboard]
    N -->|Invalid| P[Access Denied]
    
    D -->|Donor| Q[Donor Dashboard]
    D -->|Recipient| R[Recipient Dashboard]
    D -->|Admin| N
    
    Q --> S[Register Organ Donation]
    R --> T[Register Organ Need]
    O --> U[Run Matching Algorithm]
    
    S --> V[(Database)]
    T --> V
    U --> W[Create Matches]
    W --> X[Send Notifications]
    X --> Y[Enable Messaging]
```

---

## 2. User Authentication Flow

```mermaid
sequenceDiagram
    participant U as User
    participant UI as UI (AuthDialog)
    participant BAuth as Blink Auth SDK
    participant DB as Database
    participant App as App Component
    
    U->>UI: Click Sign In/Sign Up
    UI->>U: Show Auth Dialog
    
    alt Sign Up Flow
        U->>UI: Fill Form (Email, Password, Name, Role)
        
        alt Admin Registration
            U->>UI: Select Admin Role
            UI->>U: Show Admin Passcode Field
            U->>UI: Enter 12-digit Passcode
            UI->>UI: Validate Format (12 digits)
            UI->>UI: Validate Against DEFAULT_ADMIN_PASSKEY
            
            alt Invalid Passcode
                UI->>U: Show Error Toast
            end
        end
        
        UI->>BAuth: signUp(email, password, displayName, role, metadata)
        BAuth->>DB: Create User in auth.users table
        DB-->>BAuth: User Created
        BAuth->>BAuth: Set role in auth.users.role column
        
        UI->>BAuth: me() - Verify user
        BAuth-->>UI: Return User Data with Role
        
        UI->>DB: Update users.role explicitly
        DB-->>UI: Role Updated
        
        UI->>U: Show Success Toast
        UI->>App: onSuccess() callback
        
    else Sign In Flow
        U->>UI: Fill Form (Email, Password)
        UI->>BAuth: signInWithEmail(email, password)
        
        alt Invalid Credentials
            BAuth-->>UI: Error INVALID_CREDENTIALS
            UI->>U: Show Error Toast
        end
        
        BAuth->>DB: Query auth.users
        DB-->>BAuth: User Data with Role
        BAuth-->>UI: Authentication Success
        
        UI->>U: Show Success Toast
        UI->>App: onSuccess() callback
    end
    
    App->>BAuth: onAuthStateChanged listener
    BAuth-->>App: User State with Role
    
    alt User has Role
        App->>App: Parse metadata for bloodType
        App->>App: Create User Object
        
        alt Admin Role
            App->>U: Show Admin Passcode Dialog
            U->>App: Enter 12-digit Code
            App->>App: Verify Code
            
            alt Valid Code
                App->>U: Show Admin Dashboard
            else Invalid Code
                App->>U: Access Denied (3 attempts)
            end
        else Donor/Recipient Role
            App->>U: Show Role Dashboard
        end
        
    else No Role
        App->>U: Show Warning & Auth Dialog
    end
```

---

## 3. Admin Registration with Passcode

```mermaid
flowchart TD
    A[User Selects Admin Role] --> B[Admin Passcode Field Appears]
    B --> C{User Enters Passcode}
    
    C --> D{Validate Format}
    D -->|Not 12 digits| E[Show Error: Must be 12 digits]
    D -->|Valid Format| F{Compare with DEFAULT_ADMIN_PASSKEY}
    
    F -->|Mismatch| G[Show Error: Invalid pass key]
    F -->|Match| H[Proceed with Registration]
    
    H --> I[Call blink.auth.signUp]
    I --> J[User Created in DB with role='admin']
    J --> K[Sign In Successful]
    
    K --> L[Admin Passcode Dialog Appears]
    L --> M{User Enters 12-digit Code}
    
    M --> N{Verify Code}
    N -->|Valid| O[Access Granted - Show Admin Dashboard]
    N -->|Invalid| P{Attempts < 3?}
    
    P -->|Yes| Q[Increment Attempt Counter]
    Q --> M
    P -->|No| R[Lock Dialog - Close]
    
    E --> C
    G --> C
```

---

## 4. Donor Registration & Dashboard Flow

```mermaid
flowchart TD
    A[Donor Logs In] --> B[Donor Dashboard Loads]
    B --> C{Check if Donor Profile Exists}
    
    C -->|No Profile| D[Show Registration Form]
    C -->|Profile Exists| E[Show Dashboard Overview]
    
    D --> F[Fill Donor Information]
    F --> G[Organ Type Selection]
    G --> H[Blood Type Selection]
    H --> I[Medical History]
    I --> J[Health Status]
    J --> K[Location & Physical Details]
    
    K --> L[Submit Registration]
    L --> M[Create Record in donors table]
    M --> N{Registration Success?}
    
    N -->|Yes| O[Show Success Toast]
    N -->|No| P[Show Error Toast]
    
    O --> E
    P --> D
    
    E --> Q[Display Donor Stats]
    Q --> R[Profile Information Card]
    R --> S[Match Status Card]
    S --> T[Notifications Panel]
    T --> U[Messaging Panel]
    
    U --> V{Has Active Match?}
    V -->|Yes| W[Load Messages for Match]
    V -->|No| X[No Messages Available]
    
    W --> Y[Display Conversation]
    Y --> Z[Send/Receive Messages]
    
    T --> AA{New Notifications?}
    AA -->|Yes| AB[Display Unread Count]
    AA -->|No| AC[All Read]
    
    AB --> AD[Click Notification]
    AD --> AE{Notification Type}
    AE -->|Match| AF[Show Match Details]
    AE -->|Message| AG[Open Messaging Panel]
```

---

## 5. Recipient Registration & Dashboard Flow

```mermaid
flowchart TD
    A[Recipient Logs In] --> B[Recipient Dashboard Loads]
    B --> C{Check if Recipient Profile Exists}
    
    C -->|No Profile| D[Show Registration Form]
    C -->|Profile Exists| E[Show Dashboard Overview]
    
    D --> F[Fill Recipient Information]
    F --> G[Organ Needed Selection]
    G --> H[Blood Type Selection]
    H --> I[Medical Condition Details]
    I --> J[Urgency Level Selection]
    J --> K[Location Information]
    
    K --> L[Submit Registration]
    L --> M[Create Record in recipients table]
    M --> N{Registration Success?}
    
    N -->|Yes| O[Show Success Toast]
    N -->|No| P[Show Error Toast]
    
    O --> E
    P --> D
    
    E --> Q[Display Recipient Stats]
    Q --> R[Profile Information Card]
    R --> S[Match Status Card]
    S --> T[Urgency Indicator]
    T --> U[Days on Waitlist Counter]
    U --> V[Notifications Panel]
    V --> W[Messaging Panel]
    
    W --> X{Has Active Match?}
    X -->|Yes| Y[Load Messages for Match]
    X -->|No| Z[No Messages Available]
    
    Y --> AA[Display Conversation]
    AA --> AB[Send/Receive Messages]
    
    V --> AC{New Notifications?}
    AC -->|Yes| AD[Display Unread Count]
    AC -->|No| AE[All Read]
    
    AD --> AF[Click Notification]
    AF --> AG{Notification Type}
    AG -->|Match| AH[Show Match Details]
    AG -->|Message| AI[Open Messaging Panel]
    
    S --> AJ{Match Status}
    AJ -->|Waiting| AK[Yellow Badge]
    AJ -->|Matched| AL[Green Badge]
    AJ -->|In Progress| AM[Blue Badge]
```

---

## 6. Admin Dashboard & Matching Algorithm

```mermaid
flowchart TD
    A[Admin Logs In] --> B{Admin Passcode Verified?}
    
    B -->|No| C[Show Admin Passcode Dialog]
    B -->|Yes| D[Admin Dashboard Loads]
    
    C --> E{Enter 12-digit Code}
    E -->|Valid| D
    E -->|Invalid & < 3 attempts| F[Show Error - Try Again]
    E -->|Invalid & >= 3 attempts| G[Lock Access]
    
    F --> C
    
    D --> H[Load System Data]
    H --> I[Query donors table]
    I --> J[Query recipients table]
    J --> K[Query organ_matches table]
    
    K --> L[Display Dashboard Overview]
    L --> M[Stats Cards]
    M --> N[Total Donors Count]
    N --> O[Total Recipients Count]
    O --> P[Pending Matches Count]
    P --> Q[Approved Matches Count]
    
    L --> R[Tabs Navigation]
    R --> S[Matches Tab]
    R --> T[Donors Tab]
    R --> U[Recipients Tab]
    
    S --> V[Display All Matches]
    V --> W{Match Status}
    W -->|Pending| X[Show Approve/Reject Buttons]
    W -->|Approved| Y[Display Green Badge]
    W -->|Rejected| Z[Display Red Badge]
    
    X --> AA{Admin Action}
    AA -->|Approve| AB[Update match status to 'approved']
    AA -->|Reject| AC[Update match status to 'rejected']
    
    AB --> AD[Create Audit Log]
    AC --> AD
    AD --> AE[Refresh Dashboard Data]
    
    T --> AF[Display All Donors]
    AF --> AG[Show Donor Details Table]
    AG --> AH[Organ Type, Health Status, Availability]
    
    U --> AI[Display All Recipients]
    AI --> AJ[Show Recipient Details Table]
    AJ --> AK[Organ Needed, Urgency, Days on Waitlist]
    
    L --> AL{Check Preconditions}
    AL -->|No Donors| AM[Show Getting Started Help Card]
    AL -->|No Recipients| AM
    AL -->|Both Exist| AN[Enable Run Matching Algorithm Button]
    
    AN --> AO[Admin Clicks Run Matching]
    AO --> AP[Execute Matching Algorithm]
```

---

## 7. Organ Matching Algorithm Flow

```mermaid
flowchart TD
    A[Start Matching Algorithm] --> B[Load Fresh Data from DB]
    B --> C[Get All Donors]
    C --> D[Get All Recipients]
    D --> E[Get Existing Matches]
    
    E --> F[Initialize Match Counter = 0]
    F --> G{For Each Recipient}
    
    G --> H{Has Existing Match?}
    H -->|Yes - Pending/Approved| I[Skip Recipient]
    H -->|No| J[Find Compatible Donors]
    
    I --> G
    
    J --> K[Filter by Organ Type Match]
    K --> L[Filter by Availability Status]
    L --> M[Filter by Blood Type Compatibility]
    M --> N{Check Blood Compatibility}
    
    N --> O{Compatible Donors Found?}
    O -->|No| P[Log: No compatible donors]
    O -->|Yes| Q[Calculate Compatibility Scores]
    
    P --> G
    
    Q --> R[Score Factors]
    R --> S[Base Score = 70]
    S --> T{Blood Type Exact Match?}
    T -->|Yes| U[Add 15 points]
    T -->|No, Compatible| V[Add 5 points]
    
    U --> W{Same Location?}
    V --> W
    
    W -->|Yes| X[Add 10 points]
    W -->|No| Y{Urgency Level?}
    X --> Y
    
    Y -->|Critical| Z[Add 5 points]
    Y -->|Other| AA[No bonus]
    
    Z --> AB[Final Score - Cap at 100]
    AA --> AB
    
    AB --> AC[Sort Donors by Score - Highest First]
    AC --> AD[Select Best Match - Top Donor]
    
    AD --> AE[Generate Match ID]
    AE --> AF[Create Match Record in organ_matches]
    
    AF --> AG[Match Data]
    AG --> AH[donorId, recipientId]
    AH --> AI[organType, compatibilityScore]
    AI --> AJ[matchDate, status='pending']
    
    AJ --> AK[Create Donor Notification]
    AK --> AL[Title: New Match Found]
    AL --> AM[Message: Matched with recipient]
    
    AM --> AN[Create Recipient Notification]
    AN --> AO[Title: Match Found]
    AO --> AP[Message: Compatible donor found]
    
    AP --> AQ[Increment Match Counter]
    AQ --> G
    
    G -->|All Recipients Processed| AR{Match Counter > 0?}
    AR -->|Yes| AS[Show Success Toast]
    AR -->|No| AT[Show No Matches Toast]
    
    AS --> AU[Display: X new matches created]
    AT --> AV[Display: No compatible pairs found]
    
    AU --> AW[Refresh Dashboard Data]
    AV --> AW
    AW --> AX[End]
```

### Blood Type Compatibility Matrix

```mermaid
graph LR
    subgraph "Donor Blood Types → Recipient Blood Types"
        A[O-] --> B[O-, O+, A-, A+, B-, B+, AB-, AB+]
        C[O+] --> D[O+, A+, B+, AB+]
        E[A-] --> F[A-, A+, AB-, AB+]
        G[A+] --> H[A+, AB+]
        I[B-] --> J[B-, B+, AB-, AB+]
        K[B+] --> L[B+, AB+]
        M[AB-] --> N[AB-, AB+]
        O[AB+] --> P[AB+ only]
    end
```

---

## 8. Messaging System Flow

```mermaid
sequenceDiagram
    participant D as Donor Dashboard
    participant MP as MessagingPanel
    participant DB as Database
    participant R as Recipient Dashboard
    
    Note over D,R: Messaging only available when active match exists
    
    D->>DB: Query organ_matches WHERE donor_id
    DB-->>D: Return Active Match
    
    alt Has Active Match
        D->>MP: Load MessagingPanel with matchId
        MP->>DB: Query messages WHERE match_id
        DB-->>MP: Return Message History
        MP->>D: Display Conversation
        
        D->>MP: User Types Message
        MP->>MP: Validate Input (not empty)
        MP->>DB: Create Message Record
        
        Note over MP,DB: Message Data: match_id, sender_id, sender_role='donor', message, timestamp
        
        DB-->>MP: Message Created
        MP->>DB: Create Notification for Recipient
        
        Note over MP,DB: Notification: user_id=recipient_user_id, type='message', related_id=match_id
        
        DB-->>MP: Notification Created
        MP->>MP: Add Message to UI Immediately
        MP->>D: Show Success
        
        par Real-time Update
            R->>DB: Poll for New Notifications
            DB-->>R: New Message Notification
            R->>R: Show Notification Badge
            
            R->>MP: Open Messaging Panel
            MP->>DB: Query New Messages
            DB-->>MP: Return New Messages
            MP->>R: Display Updated Conversation
            
            R->>DB: Mark Messages as Read
            DB-->>R: Update is_read=1
        end
        
        R->>MP: User Types Reply
        MP->>DB: Create Message Record
        
        Note over MP,DB: Message Data: match_id, sender_id, sender_role='recipient', message, timestamp
        
        DB-->>MP: Message Created
        MP->>DB: Create Notification for Donor
        DB-->>MP: Notification Created
        MP->>R: Show Success
        
        D->>DB: Poll for New Notifications
        DB-->>D: New Message Notification
        D->>MP: Refresh Messages
        MP->>DB: Query New Messages
        DB-->>MP: Return New Messages
        MP->>D: Display Updated Conversation
        
    else No Active Match
        D->>D: Display "No active matches yet"
    end
```

---

## 9. Notification System Flow

```mermaid
flowchart TD
    A[System Event Occurs] --> B{Event Type}
    
    B -->|Match Created| C[Generate Match Notifications]
    B -->|Message Sent| D[Generate Message Notification]
    B -->|Match Status Changed| E[Generate Status Notification]
    
    C --> F[Create Donor Notification]
    F --> G[Title: New Match Found]
    G --> H[Message: Matched with recipient]
    H --> I[Type: match, related_id: match_id]
    
    C --> J[Create Recipient Notification]
    J --> K[Title: Match Found]
    K --> L[Message: Compatible donor found]
    L --> M[Type: match, related_id: match_id]
    
    D --> N[Create Notification for Recipient]
    N --> O[Title: New Message]
    O --> P[Message: You have a new message]
    P --> Q[Type: message, related_id: match_id]
    
    E --> R[Create Notification for Both Parties]
    R --> S{Status Change Type}
    S -->|Approved| T[Title: Match Approved]
    S -->|Rejected| U[Title: Match Rejected]
    S -->|In Progress| V[Title: Process Update]
    
    I --> W[Insert into notifications table]
    M --> W
    Q --> W
    T --> W
    U --> W
    V --> W
    
    W --> X[Set is_read = 0]
    X --> Y[Set created_at = current timestamp]
    Y --> Z[Store user_id for recipient]
    
    Z --> AA[User Dashboard Loads]
    AA --> AB[Query notifications WHERE user_id]
    AB --> AC{is_read = 0?}
    
    AC -->|Yes| AD[Display Unread Badge]
    AC -->|No| AE[No Badge]
    
    AD --> AF[Count Unread Notifications]
    AF --> AG[Show Count on Badge]
    
    AG --> AH[User Clicks Notification]
    AH --> AI{Notification Type}
    
    AI -->|Match| AJ[Navigate to Match Details]
    AI -->|Message| AK[Open Messaging Panel]
    AI -->|Status| AL[Show Status Update Modal]
    
    AJ --> AM[Mark Notification as Read]
    AK --> AM
    AL --> AM
    
    AM --> AN[Update is_read = 1 in DB]
    AN --> AO[Remove from Unread Count]
    AO --> AP[Update Badge Display]
```

---

## 10. Data Storage Architecture

```mermaid
graph TB
    subgraph "Frontend State Management"
        A[React Component State]
        B[User Session Data]
        C[Temporary UI State]
    end
    
    subgraph "Blink SDK Client"
        D[blink.auth API]
        E[blink.db API]
        F[Automatic Token Management]
    end
    
    subgraph "Backend - Blink Database SQLite"
        G[(auth.users table)]
        H[(donors table)]
        I[(recipients table)]
        J[(organ_matches table)]
        K[(messages table)]
        L[(notifications table)]
        M[(audit_logs table)]
        N[(tokens tables)]
    end
    
    A --> D
    A --> E
    B --> F
    
    D --> G
    D --> N
    
    E --> H
    E --> I
    E --> J
    E --> K
    E --> L
    E --> M
    
    G -->|Foreign Key: user_id| H
    G -->|Foreign Key: user_id| I
    G -->|Foreign Key: user_id| L
    G -->|Foreign Key: user_id| M
    
    H -->|Foreign Key: donor_id| J
    I -->|Foreign Key: recipient_id| J
    
    J -->|Foreign Key: match_id| K
    
    subgraph "Data Flow"
        O[User Action] --> P[Component Event Handler]
        P --> Q[Blink SDK API Call]
        Q --> R[HTTP Request to Backend]
        R --> S[Database Operation]
        S --> T[Response Data]
        T --> U[Update Component State]
        U --> V[Re-render UI]
    end
```

### Database Table Relationships

```mermaid
erDiagram
    USERS ||--o{ DONORS : "has"
    USERS ||--o{ RECIPIENTS : "has"
    USERS ||--o{ NOTIFICATIONS : "receives"
    USERS ||--o{ AUDIT_LOGS : "performs"
    
    DONORS ||--o{ ORGAN_MATCHES : "donates"
    RECIPIENTS ||--o{ ORGAN_MATCHES : "receives"
    
    ORGAN_MATCHES ||--o{ MESSAGES : "contains"
    ORGAN_MATCHES ||--o{ NOTIFICATIONS : "generates"
    
    USERS {
        string id PK
        string email
        string role
        string display_name
        string metadata
        timestamp created_at
    }
    
    DONORS {
        string id PK
        string user_id FK
        string organ_type
        string blood_type
        string health_status
        integer is_available
        timestamp registration_date
    }
    
    RECIPIENTS {
        string id PK
        string user_id FK
        string organ_needed
        string blood_type
        string urgency_level
        string match_status
        timestamp registration_date
    }
    
    ORGAN_MATCHES {
        string id PK
        string donor_id FK
        string recipient_id FK
        string organ_type
        integer compatibility_score
        string status
        timestamp match_date
    }
    
    MESSAGES {
        string id PK
        string match_id FK
        string sender_id
        string sender_role
        string message
        integer is_read
        timestamp created_at
    }
    
    NOTIFICATIONS {
        string id PK
        string user_id FK
        string title
        string message
        string type
        string related_id
        integer is_read
        timestamp created_at
    }
    
    AUDIT_LOGS {
        string id PK
        string user_id FK
        string action
        string entity_type
        string entity_id
        string details
        timestamp timestamp
    }
```

---

## Data Access Methods

### For End Users:

1. **Through UI Dashboard**
   - View your profile information
   - Check registration status
   - View matches and messages
   - Read notifications

2. **Export Data** (if implemented)
   - Request data export from admin
   - Download personal data as CSV/PDF

### For Administrators:

1. **Admin Dashboard**
   - View all donors, recipients, and matches
   - Access system statistics
   - Review audit logs

2. **Direct Database Access**
   - Supabase Dashboard: `https://supabase.com/dashboard/project/hirqccnviqtgboofafau`
   - Table Editor: View and query all tables
   - SQL Editor: Run custom queries

3. **API Access** (programmatic)
   ```javascript
   // Using Blink SDK
   const donors = await blink.db.donors.list();
   const recipients = await blink.db.recipients.list();
   const matches = await blink.db.organMatches.list();
   ```

---

## Security & Privacy Flow

```mermaid
flowchart TD
    A[User Action] --> B{Requires Authentication?}
    
    B -->|Yes| C{Check Auth Token}
    B -->|No| D[Allow Public Access]
    
    C -->|Valid| E{Check User Role}
    C -->|Invalid/Expired| F[Redirect to Sign In]
    
    E -->|Admin| G{Verify Admin Passcode}
    E -->|Donor| H[Access Donor Resources]
    E -->|Recipient| I[Access Recipient Resources]
    
    G -->|Valid| J[Access Admin Resources]
    G -->|Invalid| K[Deny Access]
    
    H --> L{Resource Belongs to User?}
    I --> L
    J --> M[Access All Resources]
    
    L -->|Yes| N[Allow Access]
    L -->|No| O[Deny Access - 403]
    
    N --> P[Log Action in audit_logs]
    M --> P
    
    P --> Q[Execute Database Operation]
    Q --> R[Return Data]
    
    R --> S[Filter Sensitive Information]
    S --> T{Data Contains PII?}
    
    T -->|Yes| U[Mask/Encrypt Sensitive Fields]
    T -->|No| V[Return Raw Data]
    
    U --> W[Return to User]
    V --> W
```

---

## Complete User Journey Examples

### Journey 1: Donor Complete Flow

```mermaid
journey
    title Donor Complete Journey
    section Registration
      Visit Website: 5: Donor
      Click Sign Up: 5: Donor
      Select Donor Role: 5: Donor
      Fill Registration Form: 4: Donor
      Submit & Authenticate: 5: Donor
    section Profile Setup
      Access Donor Dashboard: 5: Donor
      Complete Donor Profile: 4: Donor
      Submit Medical Information: 4: Donor
      Set Availability Status: 5: Donor
    section Matching Process
      Wait for Match: 3: Donor
      Receive Match Notification: 5: Donor
      Review Match Details: 4: Donor
    section Communication
      Open Messaging Panel: 5: Donor
      Send Message to Recipient: 5: Donor
      Receive Reply: 5: Donor
      Discuss Details: 4: Donor
    section Approval
      Wait for Admin Approval: 3: Donor
      Receive Approval Notification: 5: Donor
      Proceed with Donation: 5: Donor
```

### Journey 2: Recipient Complete Flow

```mermaid
journey
    title Recipient Complete Journey
    section Registration
      Visit Website: 5: Recipient
      Click Sign Up: 5: Recipient
      Select Recipient Role: 5: Recipient
      Fill Registration Form: 4: Recipient
      Submit & Authenticate: 5: Recipient
    section Profile Setup
      Access Recipient Dashboard: 5: Recipient
      Complete Recipient Profile: 4: Recipient
      Submit Medical Condition: 4: Recipient
      Set Urgency Level: 5: Recipient
    section Waiting Period
      View Waitlist Status: 3: Recipient
      Monitor Days on Waitlist: 2: Recipient
      Check for Updates Daily: 3: Recipient
    section Matching Process
      Receive Match Notification: 5: Recipient
      Review Donor Compatibility: 5: Recipient
    section Communication
      Open Messaging Panel: 5: Recipient
      Read Message from Donor: 5: Recipient
      Reply with Questions: 4: Recipient
      Coordinate Next Steps: 5: Recipient
    section Approval
      Wait for Admin Approval: 3: Recipient
      Receive Approval Notification: 5: Recipient
      Schedule Procedure: 5: Recipient
```

### Journey 3: Admin Complete Flow

```mermaid
journey
    title Admin Complete Journey
    section Access
      Visit Website: 5: Admin
      Sign In with Admin Account: 5: Admin
      Enter 12-digit Passcode: 4: Admin
      Access Admin Dashboard: 5: Admin
    section Monitoring
      Review System Stats: 5: Admin
      Check Donor Registrations: 4: Admin
      Check Recipient Registrations: 4: Admin
      View Existing Matches: 4: Admin
    section Matching
      Verify Preconditions Met: 4: Admin
      Click Run Matching Algorithm: 5: Admin
      Review Generated Matches: 5: Admin
    section Approval Process
      View Match Details: 4: Admin
      Check Compatibility Score: 5: Admin
      Review Medical Information: 4: Admin
      Approve or Reject Match: 5: Admin
    section Oversight
      Review Audit Logs: 4: Admin
      Monitor Communication: 3: Admin
      Handle Issues: 4: Admin
      Generate Reports: 4: Admin
```

---

## System States & Transitions

```mermaid
stateDiagram-v2
    [*] --> Anonymous
    
    Anonymous --> Authenticated: Sign Up/Sign In
    Authenticated --> Anonymous: Sign Out
    
    state Authenticated {
        [*] --> RoleCheck
        
        RoleCheck --> DonorRole: role=donor
        RoleCheck --> RecipientRole: role=recipient
        RoleCheck --> AdminRole: role=admin
        
        state DonorRole {
            [*] --> DonorNoProfile
            DonorNoProfile --> DonorWithProfile: Complete Registration
            DonorWithProfile --> DonorAvailable: Set Available
            DonorAvailable --> DonorMatched: Match Created
            DonorMatched --> DonorCommunicating: Send/Receive Messages
            DonorCommunicating --> DonorApproved: Admin Approves
            DonorApproved --> [*]
        }
        
        state RecipientRole {
            [*] --> RecipientNoProfile
            RecipientNoProfile --> RecipientWithProfile: Complete Registration
            RecipientWithProfile --> RecipientWaiting: On Waitlist
            RecipientWaiting --> RecipientMatched: Match Found
            RecipientMatched --> RecipientCommunicating: Send/Receive Messages
            RecipientCommunicating --> RecipientApproved: Admin Approves
            RecipientApproved --> [*]
        }
        
        state AdminRole {
            [*] --> AdminPasscodeRequired
            AdminPasscodeRequired --> AdminDashboardAccess: Passcode Verified
            AdminDashboardAccess --> AdminMonitoring: View System
            AdminMonitoring --> AdminMatching: Run Algorithm
            AdminMatching --> AdminReviewing: Review Matches
            AdminReviewing --> AdminApproving: Approve/Reject
            AdminApproving --> AdminMonitoring: Continue Oversight
        }
    }
```

---

## Error Handling Flow

```mermaid
flowchart TD
    A[User Action] --> B{Try Operation}
    
    B -->|Success| C[Return Data]
    B -->|Error| D{Error Type}
    
    D -->|Authentication Error| E[BlinkAuthError]
    D -->|Database Error| F[Database Exception]
    D -->|Validation Error| G[Validation Exception]
    D -->|Network Error| H[Network Exception]
    D -->|Unknown Error| I[Generic Error]
    
    E --> J{Error Code}
    J -->|INVALID_CREDENTIALS| K[Show: Invalid email or password]
    J -->|EMAIL_NOT_VERIFIED| L[Show: Verify email first]
    J -->|RATE_LIMITED| M[Show: Too many attempts]
    
    F --> N[Log Error to Console]
    G --> N
    H --> N
    I --> N
    
    K --> O[Display Error Toast]
    L --> O
    M --> O
    N --> O
    
    O --> P{Retryable?}
    P -->|Yes| Q[Show Retry Button]
    P -->|No| R[Show Contact Support]
    
    Q --> S[User Clicks Retry]
    S --> B
    
    R --> T[End - Manual Intervention Required]
    
    C --> U[Update UI State]
    U --> V[Show Success Message]
    V --> W[End - Success]
```

---

## Performance & Optimization

### Data Loading Strategy

```mermaid
flowchart LR
    A[Dashboard Loads] --> B[Show Loading Spinner]
    B --> C[Parallel Data Fetch]
    
    C --> D[Fetch User Profile]
    C --> E[Fetch Donor/Recipient Data]
    C --> F[Fetch Matches]
    C --> G[Fetch Messages]
    C --> H[Fetch Notifications]
    
    D --> I[Promise.all]
    E --> I
    F --> I
    G --> I
    H --> I
    
    I --> J[All Data Loaded]
    J --> K[Hide Loading Spinner]
    K --> L[Render Dashboard]
    L --> M[Enable Interactions]
```

---

## Deployment & Environment Flow

```mermaid
flowchart TD
    A[Code Changes] --> B[Commit to Git]
    B --> C[Push to GitHub]
    
    C --> D[GitHub Repository]
    D --> E[Blink Platform Build]
    
    E --> F{Build Success?}
    F -->|Yes| G[Deploy to Staging]
    F -->|No| H[Show Build Errors]
    
    G --> I[Run Tests]
    I --> J{Tests Pass?}
    
    J -->|Yes| K[Deploy to Production]
    J -->|No| L[Rollback]
    
    K --> M[Update Live Site]
    M --> N[Notify Admin]
    
    H --> O[Fix Errors]
    L --> O
    O --> A
```

---

## Key Takeaways

### For Users:
- **Donors**: Register → Complete profile → Wait for match → Communicate → Get approved
- **Recipients**: Register → Complete profile → Wait on list → Get matched → Communicate → Get approved
- **Admins**: Access with passcode → Monitor system → Run matching → Review and approve

### For Developers:
- All data flows through Blink SDK
- Authentication handled by Blink Auth
- Role-based access control enforced
- Matching algorithm considers multiple factors
- Real-time messaging via database polling
- Audit logging for all admin actions

### Security Measures:
- 12-digit admin passcode required
- Role-based dashboard access
- Token-based authentication
- Encrypted password storage
- Audit trail for all actions
- PII protection in data handling

---

*Last Updated: 2025-11-20*
*System Version: 1.0*
*Documentation maintained by: Blink AI Assistant*
