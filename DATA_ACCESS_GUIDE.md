# How to Access Stored Data - Complete Guide

## Overview
The Online Secure Organ Donation Management System stores all data in the **Blink Database (SQLite backend)**. This guide explains how users and developers can access this data through the application.

---

## 1. FOR USERS: Accessing Data Through the App UI

### A. Viewing Your Own Profile Data

#### **Donors**
1. **Sign in** with your donor account
2. You'll see the **Donor Dashboard** with:
   - **Your Donor Profile**: Organ type, blood type, health status, location, medical history
   - **Donations Status**: Whether you're available as a donor
   - **Active Matches**: List of recipients matched with you
   - **Notifications**: Updates about new matches
   - **Messages**: Private conversations with matched recipients

**Where This Data Comes From**:
- Profile data: `donors` table in Blink DB
- Matches: `organ_matches` table
- Notifications: `notifications` table
- Messages: `messages` table

#### **Recipients**
1. **Sign in** with your recipient account
2. You'll see the **Recipient Dashboard** with:
   - **Your Recipient Profile**: Organ needed, urgency level, medical condition
   - **Match Status**: Current position on waitlist
   - **Active Matches**: List of donors matched with you
   - **Notifications**: Updates about potential matches
   - **Messages**: Private conversations with matched donors

**Where This Data Comes From**:
- Profile data: `recipients` table in Blink DB
- Matches: `organ_matches` table
- Notifications: `notifications` table
- Messages: `messages` table

---

### B. Viewing Your Data as Admin

#### **Admin Dashboard Access**
1. **Sign in** with your admin account
2. You'll see the **Admin Dashboard** with three tabs:

#### **Tab 1: Matches**
- Lists all donor-recipient matches in the system
- Shows:
  - Match ID
  - Organ type
  - Compatibility score (%)
  - Match date
  - Status (pending, approved, rejected, completed)
- **Actions available**: Approve or reject pending matches
- **Data source**: `organ_matches` table

#### **Tab 2: Donors**
- Lists all registered organ donors
- Shows:
  - Donor ID
  - Organ type they can donate
  - Health status
  - Location
  - Availability (Available/Unavailable)
  - Registration date
- **No actions available** (read-only view)
- **Data source**: `donors` table

#### **Tab 3: Recipients**
- Lists all registered recipients waiting for organs
- Shows:
  - Recipient ID
  - Organ needed
  - Urgency level (critical, high, medium, low)
  - Location
  - Match status (waiting, matched, completed)
  - Days on waitlist
- **No actions available** (read-only view)
- **Data source**: `recipients` table

---

### C. Real-Time Notifications
All users receive notifications when:
- ✅ A match is found (both donor and recipient get notified)
- ✅ Match status changes (approved/rejected)
- ✅ New message arrives from your match partner
- ✅ System updates or status changes

**Viewing Notifications**:
- **Donor/Recipient Dashboard**: Bell icon shows unread count
- **Click the notification** to view details
- **Mark as Read** button to dismiss
- **Data source**: `notifications` table

---

### D. Messaging & Communication
All donor-recipient communication happens through the **Messaging Panel**:

**How to Message**:
1. Go to "Your Matches" section
2. Click "Message" on any active match
3. View conversation history
4. Type and send messages
5. Messages are saved and can be reviewed later

**What's Stored**:
- Message ID
- Sender ID and role (donor/recipient)
- Message content
- Timestamp
- Read status
- **Data source**: `messages` table

---

## 2. FOR DEVELOPERS: Accessing Data Programmatically

### A. Basic Data Loading Pattern

All data access in the app follows this standard pattern:

```typescript
// 1. LOAD: Query data from Blink database
const data = await (blink.db as any).tableName.list({
  where: { userId: user.id }  // Optional: filter by condition
});

// 2. STORE: Save to React state for UI
setState(data);

// 3. DISPLAY: Render in components
data.map(item => <ItemComponent key={item.id} {...item} />)
```

### B. Accessing Each Table

#### **1. Users Table** (Authentication Data)
```typescript
// Get current logged-in user
const user = await blink.auth.me();
console.log({
  id: user.id,
  email: user.email,
  role: user.role,           // 'admin', 'donor', or 'recipient'
  displayName: user.displayName,
  metadata: user.metadata     // Contains bloodType, preferences, etc.
});
```

**Location in App**: `src/App.tsx`
```typescript
useEffect(() => {
  const unsubscribe = blink.auth.onAuthStateChanged(async (state) => {
    if (state.user) {
      // User data is automatically loaded here
      setUser(userData);
    }
  });
}, []);
```

---

#### **2. Donors Table** (Donor Profiles)
```typescript
// Load all donors
const allDonors = await (blink.db as any).donors.list();

// Load specific donor for current user
const myDonor = await (blink.db as any).donors.list({
  where: { userId: user.id }
});

// Access donor fields
if (myDonor.length > 0) {
  const donor = myDonor[0];
  console.log({
    id: donor.id,
    organType: donor.organType,          // 'kidney', 'liver', etc.
    bloodType: donor.bloodType,           // 'A+', 'O-', etc.
    medicalHistory: donor.medicalHistory, // Text field
    healthStatus: donor.healthStatus,     // 'healthy', 'good', 'fair'
    isAvailable: donor.isAvailable,       // '1' (true) or '0' (false)
    location: donor.location,
    weight: donor.weight,
    height: donor.height,
    registrationDate: donor.registrationDate,
    lastCheckupDate: donor.lastCheckupDate
  });
}
```

**Location in App**: `src/components/DonorDashboard.tsx`
```typescript
const loadDonorProfile = async () => {
  const donors = await (blink.db as any).donors.list({
    where: { userId: user.id }
  });
  if (donors.length > 0) {
    setDonor(donors[0]);  // Store in state for display
  }
};
```

---

#### **3. Recipients Table** (Recipient Profiles)
```typescript
// Load all recipients
const allRecipients = await (blink.db as any).recipients.list();

// Load specific recipient for current user
const myRecipient = await (blink.db as any).recipients.list({
  where: { userId: user.id }
});

// Access recipient fields
if (myRecipient.length > 0) {
  const recipient = myRecipient[0];
  console.log({
    id: recipient.id,
    organNeeded: recipient.organNeeded,           // 'kidney', 'liver', etc.
    bloodType: recipient.bloodType,               // 'A+', 'O-', etc.
    urgencyLevel: recipient.urgencyLevel,         // 'critical', 'high', 'medium', 'low'
    medicalCondition: recipient.medicalCondition, // Text description
    timeOnWaitlist: recipient.timeOnWaitlist,     // Days (integer)
    matchStatus: recipient.matchStatus,           // 'waiting', 'matched', 'completed'
    location: recipient.location,
    registrationDate: recipient.registrationDate
  });
}
```

**Location in App**: `src/components/RecipientDashboard.tsx`
```typescript
const loadRecipientProfile = async () => {
  const recipients = await (blink.db as any).recipients.list({
    where: { userId: user.id }
  });
  if (recipients.length > 0) {
    setRecipient(recipients[0]);  // Store in state
  }
};
```

---

#### **4. Organ Matches Table** (Donor-Recipient Pairings)
```typescript
// Load all matches (admin only)
const allMatches = await (blink.db as any).organMatches.list();

// Load matches for specific donor
const donorMatches = await (blink.db as any).organMatches.list({
  where: { donorId: donor.id }
});

// Load matches for specific recipient
const recipientMatches = await (blink.db as any).organMatches.list({
  where: { recipientId: recipient.id }
});

// Access match fields
const match = allMatches[0];
console.log({
  id: match.id,
  donorId: match.donorId,
  recipientId: match.recipientId,
  organType: match.organType,              // What organ is being matched
  compatibilityScore: match.compatibilityScore,  // 0-100 percentage
  matchDate: match.matchDate,              // When match was created
  status: match.status,                    // 'pending', 'approved', 'rejected', 'completed'
  adminNotes: match.adminNotes             // Admin comments
});
```

**Location in App**: `src/components/AdminDashboard.tsx`
```typescript
const loadData = async () => {
  const matchesData = await (blink.db as any).organMatches.list();
  setMatches(matchesData);  // Display in table
};
```

---

#### **5. Messages Table** (Communication)
```typescript
// Load messages for a specific match
const conversation = await (blink.db as any).messages.list({
  where: { matchId: match.id }
});

// Access message fields
const message = conversation[0];
console.log({
  id: message.id,
  matchId: message.matchId,              // Which match this message belongs to
  senderId: message.senderId,            // User who sent it
  senderRole: message.senderRole,        // 'donor' or 'recipient'
  message: message.message,              // The actual text
  createdAt: message.createdAt,          // Timestamp
  isRead: message.isRead                 // '0' (unread) or '1' (read)
});
```

**Location in App**: `src/components/DonorDashboard.tsx` and `src/components/RecipientDashboard.tsx`
```typescript
const loadMessages = async (matchId: string) => {
  const messagesData = await (blink.db as any).messages.list({
    where: { matchId }
  });
  setMessages(messagesData);  // Display in chat
};
```

---

#### **6. Notifications Table** (Alerts)
```typescript
// Load all notifications for current user
const myNotifications = await (blink.db as any).notifications.list({
  where: { userId: user.id }
});

// Get unread notifications only
const unread = myNotifications.filter(n => Number(n.isRead) === 0);

// Access notification fields
const notification = myNotifications[0];
console.log({
  id: notification.id,
  userId: notification.userId,          // Who receives this notification
  title: notification.title,            // "New Match Found!"
  message: notification.message,        // Full description
  type: notification.type,              // 'match', 'status', 'system'
  relatedId: notification.relatedId,    // Link to match/entity (e.g., match ID)
  isRead: notification.isRead,          // '0' (unread) or '1' (read)
  createdAt: notification.createdAt     // Timestamp
});
```

**Location in App**: `src/components/DonorDashboard.tsx` and `src/components/RecipientDashboard.tsx`
```typescript
const loadNotifications = async () => {
  const notificationsData = await (blink.db as any).notifications.list({
    where: { userId: user.id }
  });
  setNotifications(notificationsData);  // Display in UI
};
```

---

#### **7. Audit Logs Table** (Admin Actions)
```typescript
// Load all audit logs (admin access only)
const logs = await (blink.db as any).auditLogs.list();

// Access audit log fields
const log = logs[0];
console.log({
  id: log.id,
  userId: log.userId,                   // Admin who took action
  action: log.action,                   // 'approve_match', 'reject_match', etc.
  entityType: log.entityType,           // 'organ_match', 'donor', 'recipient'
  entityId: log.entityId,               // ID of modified item
  timestamp: log.timestamp,             // When action occurred
  details: log.details                  // JSON details of the action
});
```

---

### C. Common Data Access Patterns in Code

#### **Pattern 1: Load Data on Component Mount**
```typescript
// From DonorDashboard.tsx - Example
useEffect(() => {
  loadDonorProfile();  // Called when component loads
}, [user.id]);

const loadDonorProfile = async () => {
  try {
    const donors = await (blink.db as any).donors.list({
      where: { userId: user.id }
    });
    if (donors.length > 0) {
      setDonor(donors[0]);  // Save to state for display
    }
  } catch (error) {
    console.error('Error loading donor profile:', error);
  }
};
```

#### **Pattern 2: Create New Record**
```typescript
// From DonorDashboard.tsx - Create donor profile
const handleSave = async () => {
  try {
    if (!donor) {
      const donorId = `donor_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      await (blink.db as any).donors.create({
        id: donorId,
        userId: user.id,
        organType: formData.organType,
        bloodType: formData.bloodType,
        // ... other fields
      });
      toast({ title: 'Success!', description: 'Your donor profile has been created.' });
    }
    loadDonorProfile();  // Reload to get fresh data from DB
  } catch (error) {
    toast({ title: 'Error', description: error.message, variant: 'destructive' });
  }
};
```

#### **Pattern 3: Update Existing Record**
```typescript
// From AdminDashboard.tsx - Update match status
const handleApproveMatch = async (matchId: string) => {
  try {
    await (blink.db as any).organMatches.update(matchId, {
      status: 'approved'  // Update only what changed
    });
    loadData();  // Reload all data to reflect changes
  } catch (error) {
    console.error('Error updating match:', error);
  }
};
```

#### **Pattern 4: Delete Record**
```typescript
// Example pattern (not currently in app)
const handleDelete = async (recordId: string) => {
  try {
    await (blink.db as any).tableName.delete(recordId);
    loadData();  // Reload to reflect deletion
  } catch (error) {
    console.error('Error deleting record:', error);
  }
};
```

---

## 3. DATA FILTERING & QUERIES

### Simple WHERE Clause
```typescript
// Get all donors in a specific location
const donorsInNY = await (blink.db as any).donors.list({
  where: { location: 'New York' }
});

// Get all critical recipients
const criticalRecipients = await (blink.db as any).recipients.list({
  where: { urgencyLevel: 'critical' }
});
```

### Multiple Conditions
```typescript
// Get all available donors with specific blood type
const compatibleDonors = await (blink.db as any).donors.list({
  where: {
    AND: [
      { isAvailable: '1' },
      { bloodType: 'O+' }
    ]
  }
});

// Get pending or approved matches
const activeMatches = await (blink.db as any).organMatches.list({
  where: {
    OR: [
      { status: 'pending' },
      { status: 'approved' }
    ]
  }
});
```

### Sorting & Pagination
```typescript
// Get recent donors first
const donors = await (blink.db as any).donors.list({
  orderBy: { registrationDate: 'desc' },
  limit: 10  // Get first 10 results
});

// Get matches sorted by compatibility score
const matches = await (blink.db as any).organMatches.list({
  orderBy: { compatibilityScore: 'desc' }
});
```

---

## 4. IMPORTANT NOTES

### ⚠️ Boolean Fields Return as Strings
SQLite returns boolean values as strings `"0"` or `"1"`:
```typescript
// Correct way to check
if (Number(donor.isAvailable) > 0) {
  console.log('Donor is available');
}

// Wrong way (don't do this)
if (donor.isAvailable) {  // Always truthy, even if "0"
  console.log('This will always run');
}
```

### ✅ Always Reload After Save
After creating or updating records, always reload the data to ensure UI sync:
```typescript
await (blink.db as any).donors.update(id, newData);
await loadDonorProfile();  // Reload fresh data from database
```

### 🔐 No Local Storage Used
All data is stored on Blink's secure backend. React state is only for temporary UI display:
- Refreshing the page reloads data from database
- No data is stored in browser localStorage/sessionStorage
- All data encrypted at rest and in transit

### 📊 Data Visibility by Role
| Table | Donor | Recipient | Admin |
|-------|-------|-----------|-------|
| users | Only self | Only self | All |
| donors | Only self | N/A | All |
| recipients | N/A | Only self | All |
| organ_matches | Own matches | Own matches | All |
| messages | Own messages | Own messages | All (read-only) |
| notifications | Own notifications | Own notifications | All (read-only) |
| audit_logs | N/A | N/A | All |

---

## 5. TROUBLESHOOTING

### Data Not Showing After Update?
1. Check browser console for errors
2. Verify you called `loadData()` after save
3. Check that query `where` clause matches actual data

### Getting "User has no role" Error?
1. Check that user.role was set during signup
2. Verify metadata parsing in App.tsx
3. Sign out and sign back in

### Boolean Field Comparisons Not Working?
1. Remember to use `Number()` conversion: `Number(donor.isAvailable) > 0`
2. Don't rely on truthiness of string values

### Data Not Persisting Between Page Refreshes?
1. This is expected if you're using React state only
2. Always reload from Blink DB on component mount (`useEffect`)
3. Check `src/components/DonorDashboard.tsx` for example

---

## 6. QUICK REFERENCE

| What | How to Access | Where in App |
|------|---------------|-------------|
| My User Profile | `blink.auth.me()` | Navbar |
| My Donor Profile | `blink.db.donors.list({ where: { userId } })` | DonorDashboard |
| My Recipient Profile | `blink.db.recipients.list({ where: { userId } })` | RecipientDashboard |
| My Matches | `blink.db.organMatches.list({ where: { donorId or recipientId } })` | Both Dashboards |
| My Notifications | `blink.db.notifications.list({ where: { userId } })` | Both Dashboards |
| My Messages | `blink.db.messages.list({ where: { matchId } })` | Messaging Panel |
| All Data (Admin) | `blink.db.tableName.list()` | AdminDashboard |
| Create Record | `blink.db.tableName.create({...})` | Forms |
| Update Record | `blink.db.tableName.update(id, {...})` | Admin Actions |
| Delete Record | `blink.db.tableName.delete(id)` | (Not implemented yet) |

---

## 7. NEXT STEPS

To extend data access in your app:
1. **Export/Download**: Add CSV export for dashboard tables
2. **Advanced Search**: Implement filter/search UI for finding donors/recipients
3. **Data Visualization**: Show charts/graphs of matching statistics
4. **API Integration**: Create admin reports from aggregate data
5. **Real-time Updates**: Add WebSocket listeners for live data changes

All data access follows the same pattern shown above!
