# Backend Architecture - Organ Donation Management System

## Overview

This document describes the complete backend architecture implemented using **Supabase** for the Organ Donation Management System.

## Technology Stack

- **Database**: PostgreSQL (via Supabase)
- **Authentication**: Supabase Auth
- **Backend Logic**: Supabase Edge Functions (Deno runtime)
- **Real-time**: PostgreSQL triggers and notifications
- **Security**: Row Level Security (RLS) policies

---

## Database Schema

### Tables

#### 1. **users**
Stores user account information and authentication details.
- `id`: TEXT (Primary Key) - Supabase auth user ID
- `email`: TEXT (NOT NULL) - User email address
- `email_verified`: INTEGER (DEFAULT 0) - Email verification status
- `password_hash`: TEXT - Hashed password
- `display_name`: TEXT - User's display name
- `avatar_url`: TEXT - Profile picture URL
- `phone`: TEXT - Phone number
- `phone_verified`: INTEGER (DEFAULT 0)
- `role`: TEXT - User role (admin, donor, recipient)
- `metadata`: TEXT - JSON metadata
- `created_at`: TEXT (NOT NULL)
- `updated_at`: TEXT (NOT NULL)
- `last_sign_in`: TEXT (NOT NULL)

#### 2. **donors**
Stores donor registration and medical information.
- `id`: TEXT (Primary Key)
- `user_id`: TEXT (NOT NULL, Foreign Key → users.id)
- `organ_type`: TEXT (NOT NULL) - Type of organ (kidney, liver, heart, etc.)
- `blood_type`: TEXT - Blood type (A+, B-, O+, etc.)
- `medical_history`: TEXT - Medical history details
- `health_status`: TEXT (DEFAULT 'healthy')
- `is_available`: INTEGER (DEFAULT 1) - 1 = available, 0 = unavailable
- `registration_date`: TEXT (DEFAULT CURRENT_TIMESTAMP)
- `last_checkup_date`: TEXT - Date of last medical checkup
- `location`: TEXT - Geographic location
- `weight`: REAL - Weight in kg
- `height`: REAL - Height in cm

#### 3. **recipients**
Stores recipient registration and organ needs.
- `id`: TEXT (Primary Key)
- `user_id`: TEXT (NOT NULL, Foreign Key → users.id)
- `organ_needed`: TEXT (NOT NULL) - Required organ type
- `blood_type`: TEXT - Blood type
- `urgency_level`: TEXT (NOT NULL) - critical, high, medium, low
- `medical_condition`: TEXT (NOT NULL) - Description of condition
- `time_on_waitlist`: INTEGER (DEFAULT 0) - Days on waitlist
- `registration_date`: TEXT (DEFAULT CURRENT_TIMESTAMP)
- `match_status`: TEXT (DEFAULT 'waiting') - waiting, matched, completed
- `location`: TEXT - Geographic location

#### 4. **organ_matches**
Stores donor-recipient matches.
- `id`: TEXT (Primary Key)
- `donor_id`: TEXT (NOT NULL, Foreign Key → donors.id)
- `recipient_id`: TEXT (NOT NULL, Foreign Key → recipients.id)
- `organ_type`: TEXT (NOT NULL)
- `compatibility_score`: INTEGER - Score from 0-100
- `match_date`: TEXT (DEFAULT CURRENT_TIMESTAMP)
- `status`: TEXT (DEFAULT 'pending') - pending, approved, rejected, completed
- `admin_notes`: TEXT - Admin comments

#### 5. **messages**
Stores messages between matched donors and recipients.
- `id`: TEXT (Primary Key)
- `match_id`: TEXT (NOT NULL, Foreign Key → organ_matches.id)
- `sender_id`: TEXT (NOT NULL, Foreign Key → users.id)
- `sender_role`: TEXT (NOT NULL) - donor or recipient
- `message`: TEXT (NOT NULL)
- `created_at`: TEXT (DEFAULT CURRENT_TIMESTAMP)
- `is_read`: INTEGER (DEFAULT 0)

#### 6. **notifications**
System notifications for users.
- `id`: TEXT (Primary Key)
- `user_id`: TEXT (NOT NULL, Foreign Key → users.id)
- `title`: TEXT (NOT NULL)
- `message`: TEXT (NOT NULL)
- `type`: TEXT (NOT NULL) - match, system, message, etc.
- `related_id`: TEXT - Reference to related entity
- `is_read`: INTEGER (DEFAULT 0)
- `created_at`: TEXT (DEFAULT CURRENT_TIMESTAMP)

#### 7. **audit_logs**
Tracks all important system actions.
- `id`: TEXT (Primary Key)
- `user_id`: TEXT (NOT NULL)
- `action`: TEXT (NOT NULL) - INSERT, UPDATE, DELETE
- `entity_type`: TEXT (NOT NULL) - Table name
- `entity_id`: TEXT - ID of affected entity
- `timestamp`: TEXT (DEFAULT CURRENT_TIMESTAMP)
- `details`: TEXT - JSON with old/new values

#### 8. **hospitals**
Hospital information (for future expansion).
- Additional fields as needed

---

## Row Level Security (RLS) Policies

All tables have RLS enabled with the following policies:

### Users Table
- ✅ Users can view their own profile
- ✅ Users can update their own profile
- ✅ Admins can view all users

### Donors Table
- ✅ Users can view their own donor record
- ✅ Users can create their own donor record
- ✅ Users can update their own donor record
- ✅ Admins can view all donors
- ✅ Admins can update all donors

### Recipients Table
- ✅ Users can view their own recipient record
- ✅ Users can create their own recipient record
- ✅ Users can update their own recipient record
- ✅ Admins can view all recipients
- ✅ Admins can update all recipients

### Organ Matches Table
- ✅ Users can view matches they're involved in (donor or recipient)
- ✅ Admins can manage all matches (create, read, update, delete)

### Messages Table
- ✅ Users can view messages in their matches
- ✅ Users can send messages in their matches
- ✅ Users can mark messages as read

### Notifications Table
- ✅ Users can view their own notifications
- ✅ Users can mark their notifications as read
- ✅ System can create notifications (for triggers)

### Audit Logs Table
- ✅ Admins can view all audit logs
- ✅ System can create audit logs (for triggers)

---

## Database Triggers

### 1. **Audit Logging Triggers**
Automatically creates audit logs when data changes:
- **donors_audit_trigger** - Tracks donor record changes
- **recipients_audit_trigger** - Tracks recipient record changes
- **organ_matches_audit_trigger** - Tracks match changes
- **users_audit_trigger** - Tracks user profile changes

Function: `create_audit_log()`

### 2. **Match Notification Trigger**
Automatically creates notifications when a new match is created:
- **new_match_notification_trigger** - Notifies both donor and recipient

Function: `notify_new_match()`

---

## Supabase Edge Functions

### 1. **match-algorithm**

**Purpose**: Runs the organ matching algorithm to find compatible donor-recipient pairs.

**Endpoint**: `https://hirqccnviqtgboofafau.supabase.co/functions/v1/match-algorithm`

**Method**: POST

**Authentication**: Required (Admin only)

**Request Headers**:
```javascript
{
  'Authorization': 'Bearer <user_access_token>',
  'Content-Type': 'application/json'
}
```

**Response**:
```json
{
  "success": true,
  "message": "Successfully created 3 new matches",
  "matches": [
    {
      "id": "match_...",
      "donor_id": "donor_...",
      "recipient_id": "recipient_...",
      "compatibility_score": 85
    }
  ]
}
```

**Algorithm Details**:

1. **Blood Type Compatibility** (40 points + 10 bonus for exact match)
   - Uses compatibility matrix:
     - O- can donate to all
     - O+ can donate to O+, A+, B+, AB+
     - A- can donate to A-, A+, AB-, AB+
     - A+ can donate to A+, AB+
     - B- can donate to B-, B+, AB-, AB+
     - B+ can donate to B+, AB+
     - AB- can donate to AB-, AB+
     - AB+ can only donate to AB+

2. **Urgency Level** (30 points)
   - Critical: 30 points
   - High: 20 points
   - Medium: 10 points
   - Low: 5 points

3. **Time on Waitlist** (20 points max)
   - Proportional to days on waitlist
   - Maximum 20 points for >365 days

4. **Location Proximity** (10 points)
   - Same location: 10 points

**Minimum Match Threshold**: 50 points

**Matching Logic**:
- Fetches all available donors (is_available = 1)
- Fetches all waiting recipients (match_status = 'waiting')
- For each recipient, finds the best matching donor
- Creates match record in database
- Sends notifications to both parties
- Prevents duplicate matches

---

## Authentication Flow

### Sign Up
1. User provides email, password, display_name, and role
2. Supabase Auth creates user account
3. User record created in `users` table with role
4. Email verification sent (if configured)

### Sign In
1. User provides email and password
2. Supabase Auth validates credentials
3. Returns access token and user data
4. Frontend stores token and loads user-specific dashboard

### Role-Based Access
- **Admin**: Full access to all data, matching algorithm, approval/rejection
- **Donor**: Access to donor dashboard, profile, messages
- **Recipient**: Access to recipient dashboard, profile, messages

---

## API Integration

### Frontend → Supabase

The frontend uses two approaches:

#### 1. **Blink SDK** (Primary)
For general CRUD operations:
```typescript
import { blink } from '../lib/blink';

// Create donor record
await blink.db.donors.create({
  id: 'donor_...',
  userId: user.id,
  organType: 'kidney',
  bloodType: 'A+',
  isAvailable: '1'
});

// Fetch donors
const donors = await blink.db.donors.list();
```

#### 2. **Supabase Client** (For Edge Functions & Realtime)
For calling edge functions and advanced features:
```typescript
import { supabasePromise } from '../lib/supabase';

// Call matching algorithm
const supabase = await supabasePromise;
const { data, error } = await supabase.functions.invoke('match-algorithm', {
  headers: {
    Authorization: `Bearer ${session.access_token}`,
  },
});
```

---

## Security Features

### 1. **Row Level Security (RLS)**
- All tables protected by RLS policies
- Users can only access their own data
- Admins have elevated permissions

### 2. **JWT Authentication**
- All API requests require valid JWT token
- Tokens issued by Supabase Auth
- Automatic token refresh

### 3. **Admin Verification**
- Edge functions verify admin role before execution
- Double-check at database and function level

### 4. **Audit Logging**
- All data changes tracked automatically
- Includes user ID, action, timestamp, old/new values
- Admins can review audit trail

### 5. **Data Privacy**
- Health information protected by RLS
- Messages only visible to involved parties
- Notifications only visible to recipient

---

## Environment Variables

Required in Supabase Edge Functions:

```bash
SUPABASE_URL=https://hirqccnviqtgboofafau.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

These are automatically provided by Supabase when deploying edge functions.

---

## Testing the Backend

### 1. **Test Authentication**
```bash
# Sign up
curl -X POST https://hirqccnviqtgboofafau.supabase.co/auth/v1/signup \
  -H "apikey: <anon_key>" \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'

# Sign in
curl -X POST https://hirqccnviqtgboofafau.supabase.co/auth/v1/token?grant_type=password \
  -H "apikey: <anon_key>" \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'
```

### 2. **Test Edge Function**
```bash
curl -X POST https://hirqccnviqtgboofafau.supabase.co/functions/v1/match-algorithm \
  -H "Authorization: Bearer <user_access_token>" \
  -H "Content-Type: application/json"
```

### 3. **Test RLS Policies**
```sql
-- Set role to authenticated user
SET request.jwt.claims TO '{"sub": "<user_id>"}';

-- Try to access data
SELECT * FROM donors; -- Should only return user's own records
```

---

## Deployment

### Database Setup
✅ All tables created and configured
✅ RLS policies enabled
✅ Triggers and functions deployed

### Edge Functions
✅ match-algorithm deployed to Supabase
- Endpoint: `/functions/v1/match-algorithm`
- Status: ACTIVE
- JWT Verification: Enabled

### Frontend Integration
✅ AdminDashboard updated to use edge function
✅ Supabase client configured and integrated
✅ Authentication flow working

---

## Future Enhancements

1. **Additional Edge Functions**
   - Email notification service
   - SMS notification service
   - Report generation
   - Analytics dashboard

2. **Database Improvements**
   - Add indexes for performance
   - Implement soft deletes
   - Add data archival

3. **Security Enhancements**
   - Rate limiting on sensitive operations
   - Enhanced audit logging
   - IP-based access controls

4. **Features**
   - Real-time updates via Supabase Realtime
   - File uploads for medical documents
   - Integration with hospital systems

---

## Support & Maintenance

### Monitoring
- Check Supabase Dashboard for errors
- Review audit logs regularly
- Monitor edge function performance

### Backup
- Supabase provides automatic daily backups
- Manual backups can be triggered via dashboard

### Logs
- Edge function logs: Supabase Dashboard → Functions → match-algorithm → Logs
- Database logs: Supabase Dashboard → Database → Logs
- Auth logs: Supabase Dashboard → Authentication → Logs

---

## Connection Information

**Supabase Project**: hirqccnviqtgboofafau
**Region**: ap-southeast-2
**Database Host**: db.hirqccnviqtgboofafau.supabase.co

**API URLs**:
- REST API: https://hirqccnviqtgboofafau.supabase.co/rest/v1
- Auth API: https://hirqccnviqtgboofafau.supabase.co/auth/v1
- Functions: https://hirqccnviqtgboofafau.supabase.co/functions/v1

**Dashboard**: https://supabase.com/dashboard/project/hirqccnviqtgboofafau

---

## Conclusion

The backend is now fully configured with:
- ✅ Complete database schema
- ✅ Row Level Security policies
- ✅ Automated triggers for notifications and auditing
- ✅ Edge function for matching algorithm
- ✅ Integrated authentication
- ✅ Frontend integration complete

The system is production-ready and secure, with comprehensive data protection and audit capabilities.
