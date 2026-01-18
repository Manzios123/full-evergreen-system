# Frontend Update Requirements for Survey System

## Overview
The survey system now supports **two types of surveys** for volunteers:
1. **Personal Volunteer Surveys** - Surveys about themselves (pre/post-pilot)
2. **Student Activity Surveys** - Surveys about student activities in their assigned pilot

## Required Frontend Changes

### 1. **Volunteer surveys Page** (`/surveys` or `/volunteer/surveys`)

**Current State:**
- Shows a flat list of surveys
- No distinction between survey types
- Simple status display

**New Requirements:**
```typescript
// Page Structure:
Volunteer surveys
├── "Your Personal Surveys" Section
│   ├── [Survey Card] - Personal Pre-Survey (Status: Assigned)
│   └── [Survey Card] - Personal Post-Survey (Status: Completed)
│
└── "Student Activity Surveys" Section
    ├── [Survey Card] - Student Mid-Pilot Survey (Status: In Progress)
    └── [Survey Card] - Student Post-Pilot Survey (Status: Assigned)
```

**Visual Design Elements:**
- **Section Headers**: Clear separation between "Your Personal Surveys" and "Student Activity Surveys"
- **Badges/Indicators**:
  - Survey Type Badge: `Personal` (blue) vs `Student Activity` (green)
  - Status Badge: `Assigned` (blue), `In Progress` (yellow), `Completed` (green)
- **Survey Cards**: Include:
  - Survey name
  - Survey description
  - Due date (with color coding: red for overdue, orange for <3 days, black for normal)
  - Status indicator
  - Survey type indicator

### 2. **Survey Filling Page** (`/survey/:assignmentId`)

**Current State:**
- Direct form display
- Simple submit button

**New 3-Step Workflow:**
```typescript
// New Flow:
1. Page Load → Check if survey is completed
   - If completed: Show read-only view
   - If not completed: Auto-call POST /api/survey-assignments/start

2. Form Display
   - Show form with questions
   - Status indicator: "In Progress"

3. Submission
   - Submit → POST /api/survey-assignments/submit-response
   - On success: Show success message, update status to "Completed"
```

**UI Elements Needed:**
- **Status Banner**: Shows current status at top of page
- **Read-Only View**: For completed surveys (show submitted responses, submission date)
- **Editing Prevention**: Disable form if `can_edit: false`
- **Submission Confirmation**: Modal or toast message on successful submission

### 3. **New Page: My Survey Submissions** (`/volunteer/submissions`)

**Purpose:**
- Volunteers can view all surveys they've submitted (both personal and student)

**Page Structure:**
```typescript
My Submitted Surveys
├── Tabs:
│   ├── Personal Surveys (2)
│   └── Student Surveys (3)
│
├── List Items:
│   ├── [Submission Card]
│   │   - Survey name
│   │   - Submission date
│   │   - View button → Opens read-only modal
│   ├── ...
```

**Features:**
- Filter by survey type
- Sort by submission date (newest first)
- View submission details in modal
- Export/print option

### 4. **Navigation Updates**

**Add to Volunteer Navigation:**
- surveys (existing)
- **My Submissions** (new)
- Logout (existing)

### 5. **API Integration Updates**

**New/Updated API Calls:**
```typescript
// 1. Get volunteer assignments (UPDATED)
GET /api/survey-assignments/volunteer
// Returns: Array with assignment_type field

// 2. Start survey (NEW)
POST /api/survey-assignments/start
// Body: { assignment_id: string }

// 3. Submit response (UPDATED)
POST /api/survey-assignments/submit-response
// Body: { assignment_id: string, responses: Array }

// 4. Get survey details (UPDATED)
GET /api/survey-assignments/:id
// Returns: { can_edit: boolean, completed: boolean, ... }

// 5. Get student responses (NEW)
GET /api/survey-assignments/student-responses
// Returns: List of submitted student surveys
```

### 6. **Component Library Additions**

**Required New Components:**

1. **StatusBadge Component**:
```tsx
<StatusBadge 
  status="assigned" // 'assigned' | 'in_progress' | 'completed' | 'pending'
  variant="compact" // 'compact' | 'full'
/>
```

2. **SurveyTypeBadge Component**:
```tsx
<SurveyTypeBadge 
  type="volunteer_personal" // 'volunteer_personal' | 'student_survey'
/>
```

3. **SurveyCard Component** (updated):
```tsx
<SurveyCard
  assignment={assignment}
  onClick={() => navigateToSurvey(assignment.id)}
  showType={true}
  showStatus={true}
  showDueDate={true}
/>
```

4. **ReadOnlySurvey Component**:
```tsx
<ReadOnlySurvey
  questions={questions}
  responses={submittedResponses}
  submittedAt={submittedAt}
/>
```

### 7. **Status Flow Visualization**

**Color Coding for Status:**
- `assigned`: Blue (`#3B82F6`) - "Ready to Start"
- `in_progress`: Yellow (`#F59E0B`) - "In Progress"
- `completed`: Green (`#10B981`) - "Completed"
- `pending`: Gray (`#6B7280`) - "Pending Activation" (for admin view only)

### 8. **Error States and Loading**

**Required States:**
1. **Loading State**: When fetching assignments or starting survey
2. **Empty State**: No surveys available
3. **Error State**: API failure
4. **Submission Blocked**: When trying to edit completed survey

### 9. **Mobile Responsiveness**

**Breakpoints:**
- Desktop (>768px): Side-by-side cards, full details
- Tablet (480px-768px): Stacked cards, reduced details
- Mobile (<480px): Simple list, essential info only

### 10. **Accessibility Requirements**

**ARIA Labels:**
- Survey type announcements
- Status changes
- Form validation errors
- Success/error messages

## Implementation Priority

### Phase 1: Critical Changes (Must Have)
1. Update volunteer surveys to show both survey types
2. Add status badges to all surveys
3. Update survey filling page with start/submit flow
4. Prevent editing of completed surveys

### Phase 2: Enhanced UX (Should Have)
1. Add "My Submissions" page
2. Improve status visualization
3. Add survey type indicators
4. Better loading/error states

### Phase 3: Nice to Have
1. Export functionality
2. Advanced filtering
3. Progress tracking
4. Email notifications

## Example Mockup

```
╔═══════════════════════════════════════════════════════════════════╗
║                        VOLUNTEER surveys                        ║
╠═══════════════════════════════════════════════════════════════════╣
║                                                                   ║
║  ┌─────────────────────────────────────────────────────────┐     ║
║  │                    Your Personal Surveys                 │     ║
║  ├─────────────────────────────────────────────────────────┤     ║
║  │  [Personal] Pre-Pilot Survey       Due: Jan 22   [Start]│     ║
║  │  [Personal] Post-Pilot Survey      Due: Feb 15  [Review]│     ║
║  └─────────────────────────────────────────────────────────┘     ║
║                                                                   ║
║  ┌─────────────────────────────────────────────────────────┐     ║
║  │                 Student Activity Surveys                 │     ║
║  ├─────────────────────────────────────────────────────────┤     ║
║  │  [Student] Mid-Pilot Activities  Due: Jan 25   [Resume] │     ║
║  │  [Student] Final Activities      Due: Feb 10   [Start]  │     ║
║  └─────────────────────────────────────────────────────────┘     ║
║                                                                   ║
║  [ View My Submitted Surveys ]                                   ║
╚═══════════════════════════════════════════════════════════════════╝
```

## API Response Handling Examples

```typescript
// Example 1: Volunteer surveys Response
const assignments = [
  {
    id: "assignment-1",
    survey_name: "Pre-Pilot Volunteer Survey",
    survey_type: "volunteer",
    assignment_type: "volunteer_personal",
    status: "assigned",
    due_date: "2026-01-22",
    // ... other fields
  },
  {
    id: "assignment-2",
    survey_name: "Student Mid-Pilot Activities",
    survey_type: "student",
    assignment_type: "student_survey",
    status: "in_progress",
    due_date: "2026-01-25",
    // ... other fields
  }
];

// Example 2: Survey Detail Response
const surveyDetails = {
  assignment: { /* ... */ },
  questions: [ /* ... */ ],
  completed: false,
  completed_at: null,
  response_id: null,
  can_edit: true  // Critical for UI logic
};
```

## Frontend Tech Stack Assumptions

- **Framework**: React (with TypeScript preferred)
- **State Management**: React Query / SWR for API calls
- **Styling**: Tailwind CSS or similar utility-first CSS
- **Routing**: React Router
- **Icons**: Heroicons or similar icon library

## Testing Requirements

1. **Unit Tests**:
   - Status badge rendering
   - Survey type detection
   - Form submission flow

2. **Integration Tests**:
   - Complete survey flow (start → fill → submit)
   - Read-only mode for completed surveys
   - surveys grouping logic

3. **E2E Tests**:
   - Volunteer can see both survey types
   - Cannot edit completed survey
   - Student survey submission appears in "My Submissions"
