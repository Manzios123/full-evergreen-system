# Evergreen Volunteer Platform API Testing Script
# Comprehensive testing tool for all API endpoints

# ============================================
# CONFIGURATION
# ============================================

$global:BaseUrl = "https://evergreen-backend-prod.manzisamuel876.workers.dev"
$global:AuthToken = $null
$global:CurrentUser = $null
$global:TestData = @{
    PilotId = $null
    ActivityId = $null
    SchoolId = $null
    UserId = $null
    TemplateId = $null
    SurveyResponseId = $null
    PhotoId = $null
}

# Color scheme for better UX
$global:Colors = @{
    Success = "Green"
    Error = "Red"
    Warning = "Yellow"
    Info = "Cyan"
    Prompt = "Magenta"
    Header = "White"
    SubHeader = "Gray"
}

# ============================================
# UTILITY FUNCTIONS
# ============================================

function Write-Colored {
    param(
        [string]$Message,
        [string]$Color = "White"
    )
    Write-Host $Message -ForegroundColor $Color
}

function Show-Header {
    Clear-Host
    Write-Colored "=========================================" $Colors.Header
    Write-Colored "EVERGREEN VOLUNTEER PLATFORM API TESTER" $Colors.Header
    Write-Colored "=========================================" $Colors.Header
    Write-Host ""
}

function Show-Menu {
    param(
        [string]$Title,
        [array]$Options,
        [string]$BackOption = "Back to Main Menu"
    )
    
    Show-Header
    Write-Colored "$Title" $Colors.SubHeader
    Write-Host ""
    
    for ($i = 0; $i -lt $Options.Count; $i++) {
        Write-Colored "  $($i+1). $($Options[$i].Name)" $Colors.Info
        if ($Options[$i].Description) {
            Write-Colored "     $($Options[$i].Description)" $Colors.Prompt
        }
    }
    
    if ($BackOption) {
        Write-Colored "  0. $BackOption" $Colors.Warning
    }
    
    Write-Host ""
    $choice = Read-Host "Select an option"
    return $choice
}

function Invoke-ApiRequest {
    param(
        [string]$Method,
        [string]$Endpoint,
        [object]$Body = $null,
        [hashtable]$QueryParams = @{},
        [bool]$RequireAuth = $true
    )
    
    # Build URL with query parameters
    $url = "$global:BaseUrl$Endpoint"
    if ($QueryParams.Count -gt 0) {
        $queryString = ($QueryParams.GetEnumerator() | ForEach-Object { 
            "$($_.Key)=$([System.Web.HttpUtility]::UrlEncode($_.Value))" 
        }) -join '&'
        $url = "$url?$queryString"
    }
    
    # Prepare headers
    $headers = @{
        "Content-Type" = "application/json"
    }
    
    if ($RequireAuth -and $global:AuthToken) {
        $headers["Authorization"] = "Bearer $global:AuthToken"
    }
    
    try {
        Write-Colored "`n[$Method] $url" $Colors.Info
        
        if ($Body) {
            Write-Colored "Request Body:" $Colors.Prompt
            Write-Colored ($Body | ConvertTo-Json -Depth 10) $Colors.Prompt
        }
        
        # Use SkipHttpErrorCheck to handle errors manually
        $response = Invoke-RestMethod -Method $Method -Uri $url -Headers $headers `
            -Body ($Body ? ($Body | ConvertTo-Json -Depth 10) : $null) `
            -ErrorAction SilentlyContinue `
            -StatusCodeVariable statusCode `
            -ResponseHeadersVariable responseHeaders
        
        if ($statusCode -ge 200 -and $statusCode -lt 300) {
            Write-Colored "`nResponse Status: SUCCESS ($statusCode)" $Colors.Success
            Write-Colored "Response Data:" $Colors.Success
            $formattedResponse = $response | ConvertTo-Json -Depth 10
            Write-Colored $formattedResponse $Colors.Success
            return $response
        }
        else {
            Write-Colored "`nResponse Status: ERROR ($statusCode)" $Colors.Error
            Write-Colored "Error Details:" $Colors.Error
            $formattedResponse = $response | ConvertTo-Json -Depth 10
            Write-Colored $formattedResponse $Colors.Error
            return $null
        }
    }
    catch {
        Write-Colored "`nRequest failed: $($_.Exception.Message)" $Colors.Error
        return $null
    }
}

function Prompt-Input {
    param(
        [string]$Message,
        [string]$Default = "",
        [bool]$IsPassword = $false,
        [string]$ValidationPattern = ""
    )
    
    while ($true) {
        if ($IsPassword) {
            $secure = Read-Host $Message -AsSecureString
            $input = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto(
                [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
            )
        }
        else {
            $input = Read-Host "$Message $(if($Default){"[$Default]"})"
            if ([string]::IsNullOrEmpty($input) -and $Default) {
                $input = $Default
            }
        }
        
        if ([string]::IsNullOrEmpty($input)) {
            Write-Colored "This field is required!" $Colors.Warning
            continue
        }
        
        if ($ValidationPattern -and -not ($input -match $ValidationPattern)) {
            Write-Colored "Invalid format!" $Colors.Warning
            continue
        }
        
        return $input
    }
}

function Save-TestData {
    param(
        [hashtable]$Data
    )
    
    foreach ($key in $Data.Keys) {
        if ($global:TestData.ContainsKey($key)) {
            $global:TestData[$key] = $Data[$key]
        }
    }
    
    # Save to file for persistence
    $global:TestData | ConvertTo-Json | Out-File "test-data.json"
}

function Load-TestData {
    if (Test-Path "test-data.json") {
        $savedData = Get-Content "test-data.json" | ConvertFrom-Json
        foreach ($property in $savedData.PSObject.Properties) {
            if ($global:TestData.ContainsKey($property.Name)) {
                $global:TestData[$property.Name] = $property.Value
            }
        }
    }
}

# ============================================
# AUTHENTICATION MODULE
# ============================================

function Show-AuthMenu {
    $options = @(
        @{Name="Login"; Description="Authenticate as user"},
        @{Name="Register"; Description="Create new user (admin/coordinator only)"},
        @{Name="Get My Profile"; Description="View current user details"},
        @{Name="Update Profile"; Description="Update current user info"},
        @{Name="Change Password"; Description="Update password"},
        @{Name="Logout"; Description="Clear current session"}
    )
    
    do {
        $choice = Show-Menu -Title "AUTHENTICATION & USER MANAGEMENT" -Options $options
        
        switch ($choice) {
            "1" { Invoke-Login }
            "2" { Invoke-Register }
            "3" { Invoke-GetMyProfile }
            "4" { Invoke-UpdateProfile }
            "5" { Invoke-ChangePassword }
            "6" { Invoke-Logout }
            "0" { return }
            default { Write-Colored "Invalid option!" $Colors.Error; pause }
        }
    } while ($true)
}

function Invoke-Login {
    Show-Header
    Write-Colored "LOGIN" $Colors.SubHeader
    Write-Host ""
    
    $email = Prompt-Input -Message "Email"
    $password = Prompt-Input -Message "Password" -IsPassword $true
    
    $body = @{
        email = $email
        password = $password
    }
    
    $response = Invoke-ApiRequest -Method POST -Endpoint "/api/auth/login" -Body $body -RequireAuth $false
    
    if ($response -and $response.token) {
        $global:AuthToken = $response.token
        $global:CurrentUser = $response.user
        Write-Colored "Login successful!" $Colors.Success
        Write-Colored "Welcome, $($response.user.full_name) ($($response.user.role))" $Colors.Success
        Save-TestData @{UserId = $response.user.id}
    }
    
    pause
}

function Invoke-AssignPreSurveyToAllVolunteers {
     Show-Header
    Write-Colored "ASSIGN PRE-SURVEY TO ALL VOLUNTEERS (FIXED)" $Colors.SubHeader
    Write-Host ""
    
    if (-not $global:AuthToken) {
        Write-Colored "Login required!" $Colors.Warning
        pause
        return
    }
    
    $pilotId = Prompt-Input -Message "Pilot ID" -Default "8172a27b-e81c-42ad-8dde-56a6020b9b22"
    
    Write-Colored "`nUsing direct API call method..." $Colors.Info
    
    # Build the request
    $body = @{
        pilot_id = $pilotId
    }
    
    Write-Colored "Sending request to bulk-assign-pre endpoint..." $Colors.Info
    
    # Use the direct API call
    $response = Invoke-ApiRequest -Method POST -Endpoint "/api/survey-assignments/bulk-assign-pre" -Body $body
    
    if ($response) {
        Write-Colored "`n✅ BULK ASSIGNMENT COMPLETE" $Colors.Success
        Write-Colored "=================================" $Colors.Success
        
        if ($response.message) {
            Write-Colored "Message: $($response.message)" $Colors.Info
        }
        
        if ($response.assigned -ne $null) {
            Write-Colored "Assigned to new volunteers: $($response.assigned)" $Colors.Info
        }
        
        if ($response.already_assigned -ne $null) {
            Write-Colored "Already assigned (skipped): $($response.already_assigned)" $Colors.Info
        }
        
        if ($response.errors -ne $null) {
            $color = if($response.errors -gt 0){$Colors.Error}else{$Colors.Success}
            Write-Colored "Errors: $($response.errors)" -Color $color
        }
        
        if ($response.due_date) {
            Write-Colored "Due Date: $($response.due_date)" $Colors.Info
        }
    }
    
    pause
}

function Invoke-ManualIndividualAssignment {
    Show-Header
    Write-Colored "MANUAL INDIVIDUAL SURVEY ASSIGNMENT" $Colors.SubHeader
    Write-Host ""
    
    if (-not $global:AuthToken) {
        Write-Colored "Login required!" $Colors.Warning
        pause
        return
    }
    
    $volunteerId = Prompt-Input -Message "Volunteer User ID" -Default $global:TestData.UserId
    $pilotId = Prompt-Input -Message "Pilot ID" -Default $global:TestData.PilotId
    
    Write-Colored "`n1. Auto-assign pre-survey (with student surveys)" $Colors.Info
    Write-Colored "2. Manual post-survey assignment" $Colors.Info
    Write-Colored "3. Assign student survey to pilot" $Colors.Info
    
    $choice = Read-Host "`nSelect assignment type"
    
    switch ($choice) {
        "1" {
            $body = @{
                volunteer_id = $volunteerId
                pilot_id = $pilotId
            }
            Write-Colored "`nAuto-assigning pre-survey..." $Colors.Info
            $response = Invoke-ApiRequest -Method POST -Endpoint "/api/survey-assignments/auto-assign-pre" -Body $body
            
            if ($response) {
                Write-Colored "✅ Pre-survey assigned successfully!" $Colors.Success
                Write-Colored "Assignment ID: $($response.assignment_id)" $Colors.Info
                Write-Colored "Due Date: $($response.due_date)" $Colors.Info
                if ($response.student_assignment_ids.Count -gt 0) {
                    Write-Colored "Student assignments also created." $Colors.Info
                }
            }
        }
        "2" {
            $dueDays = Read-Host "Due in how many days? [7]"
            if ([string]::IsNullOrEmpty($dueDays)) { $dueDays = 7 }
            
            $body = @{
                volunteer_id = $volunteerId
                pilot_id = $pilotId
                due_date_days = [int]$dueDays
            }
            
            Write-Colored "`nAssigning post-survey..." $Colors.Info
            $response = Invoke-ApiRequest -Method POST -Endpoint "/api/survey-assignments/manual-assign-post" -Body $body
            
            if ($response) {
                Write-Colored "✅ Post-survey assigned successfully!" $Colors.Success
                Write-Colored "Assignment ID: $($response.assignment_id)" $Colors.Info
                Write-Colored "Due Date: $($response.due_date)" $Colors.Info
            }
        }
        "3" {
            $templateId = Prompt-Input -Message "Student Survey Template ID" -Default "student_pre_template_001"
            $dueDays = Read-Host "Due in how many days? [7]"
            if ([string]::IsNullOrEmpty($dueDays)) { $dueDays = 7 }
            
            $body = @{
                pilot_id = $pilotId
                survey_template_id = $templateId
                due_date_days = [int]$dueDays
            }
            
            Write-Colored "`nAssigning student survey to pilot..." $Colors.Info
            $response = Invoke-ApiRequest -Method POST -Endpoint "/api/survey-assignments/assign-student" -Body $body
            
            if ($response) {
                Write-Colored "✅ Student survey assigned to pilot successfully!" $Colors.Success
                Write-Colored "Assignment ID: $($response.assignment_id)" $Colors.Info
                Write-Colored "Due Date: $($response.due_date)" $Colors.Info
            }
        }
        default {
            Write-Colored "Invalid selection!" $Colors.Error
        }
    }
    
    pause
}

function Invoke-AutoAssignOnJoin {
    Show-Header
    Write-Colored "AUTO-ASSIGN ON PILOT JOIN" $Colors.SubHeader
    Write-Host ""
    
    $volunteerId = Prompt-Input -Message "Volunteer User ID (who just joined)" -Default $global:TestData.UserId
    $pilotId = Prompt-Input -Message "Pilot ID they joined" -Default $global:TestData.PilotId
    
    $body = @{
        volunteer_id = $volunteerId
        pilot_id = $pilotId
    }
    
    Write-Colored "`nAuto-assigning surveys to new volunteer..." $Colors.Info
    $response = Invoke-ApiRequest -Method POST -Endpoint "/api/survey-assignments/auto-assign-on-join" -Body $body
    
    if ($response) {
        Write-Colored "✅ Surveys auto-assigned on join!" $Colors.Success
        Write-Colored "Assignment ID: $($response.assignment_id)" $Colors.Info
        Write-Colored "Due Date: $($response.due_date)" $Colors.Info
    }
    
    pause
}

function Invoke-Register {
    Show-Header
    Write-Colored "REGISTER NEW USER (Admin/Coordinator Only)" $Colors.SubHeader
    Write-Host ""
    
    # Check if user is already logged in
    if (-not $global:AuthToken) {
        Write-Colored "You need to log in first as admin or coordinator!" $Colors.Warning
        Write-Colored "Please use the Login option first." $Colors.Info
        pause
        return
    }
    
    # Display current user info
    if ($global:CurrentUser) {
        Write-Colored "Logged in as: $($global:CurrentUser.full_name) ($($global:CurrentUser.role))" $Colors.Info
        Write-Host ""
    }
    
    # Get user details
    $email = Prompt-Input -Message "Email"
    $fullName = Prompt-Input -Message "Full Name"
    $password = Prompt-Input -Message "Password" -IsPassword $true
    $role = Read-Host "Role (volunteer/coordinator/admin) [volunteer]"
    if ([string]::IsNullOrEmpty($role)) { $role = "volunteer" }
    
    # Validate role
    $validRoles = @("volunteer", "coordinator", "admin")
    if ($validRoles -notcontains $role) {
        Write-Colored "Invalid role. Must be one of: volunteer, coordinator, admin" $Colors.Error
        pause
        return
    }
    
    # First, check if user exists by trying to get user list
    Write-Colored "`nChecking if user already exists..." $Colors.Info
    $allUsers = Invoke-ApiRequest -Method GET -Endpoint "/api/users"
    
    if ($allUsers -and $allUsers.users) {
        $existingUser = $allUsers.users | Where-Object { $_.email -eq $email }
        if ($existingUser) {
            Write-Colored "`n❌ User with email '$email' already exists!" $Colors.Error
            Write-Colored "   User ID: $($existingUser.id)" $Colors.Info
            Write-Colored "   Name: $($existingUser.full_name)" $Colors.Info
            Write-Colored "   Role: $($existingUser.role)" $Colors.Info
            Write-Colored "`nPlease use a different email address." $Colors.Warning
            
            $choice = Read-Host "`nDo you want to (1) Use different email, (2) Update existing user, or (3) Cancel? [3]"
            if ($choice -eq "1") {
                Invoke-Register  # Recursively call with different email
                return
            } elseif ($choice -eq "2") {
                # Update existing user
                Write-Colored "Updating existing user..." $Colors.Info
                
                $updateBody = @{
                    full_name = $fullName
                    role = $role
                }
                
                # Add pilot/school assignments if requested
                if ($role -ne "admin") {
                    $assignPilot = Read-Host "Assign to pilot? (y/n) [n]"
                    if ($assignPilot -eq "y") {
                        $pilotId = Prompt-Input -Message "Pilot ID (or leave empty to skip)"
                        if ($pilotId) {
                            $updateBody.pilot_ids = @($pilotId)
                        }
                    }
                    
                    if ($role -eq "volunteer") {
                        $assignSchool = Read-Host "Assign to school? (y/n) [n]"
                        if ($assignSchool -eq "y") {
                            $schoolId = Prompt-Input -Message "School ID (or leave empty to skip)"
                            if ($schoolId) {
                                $updateBody.school_ids = @($schoolId)
                            }
                        }
                    }
                }
                
                $response = Invoke-ApiRequest -Method PUT -Endpoint "/api/users/$($existingUser.id)" -Body $updateBody
                
                if ($response) {
                    Write-Colored "User updated successfully!" $Colors.Success
                    Save-TestData @{UserId = $existingUser.id}
                }
                pause
                return
            } else {
                Write-Colored "Registration cancelled." $Colors.Warning
                pause
                return
            }
        }
    }
    
    # If we get here, user doesn't exist or we couldn't check
    Write-Colored "Creating new user..." $Colors.Info
    
    $body = @{
        email = $email
        full_name = $fullName
        password = $password
        role = $role
    }
    
    # Optional: Ask for pilot/school assignments
    if ($role -ne "admin") {
        $assignPilot = Read-Host "Assign to pilot? (y/n) [n]"
        if ($assignPilot -eq "y") {
            $pilotId = Prompt-Input -Message "Pilot ID (or leave empty to skip)"
            if ($pilotId) {
                $body.pilot_ids = @($pilotId)
            }
        }
        
        if ($role -eq "volunteer") {
            $assignSchool = Read-Host "Assign to school? (y/n) [n]"
            if ($assignSchool -eq "y") {
                $schoolId = Prompt-Input -Message "School ID (or leave empty to skip)"
                if ($schoolId) {
                    $body.school_ids = @($schoolId)
                }
            }
        }
    }
    
    Write-Colored "`nSending registration request..." $Colors.Info
    Write-Colored "Request Body:" $Colors.Prompt
    Write-Colored ($body | ConvertTo-Json -Depth 10) $Colors.Prompt
    
    $response = Invoke-ApiRequest -Method POST -Endpoint "/api/users" -Body $body
    
    if ($response) {
        # Handle different response structures
        if ($response.user -and $response.user.id) {
            Save-TestData @{UserId = $response.user.id}
            Write-Colored "✅ User created successfully! User ID: $($response.user.id)" $Colors.Success
        } elseif ($response.id) {
            Save-TestData @{UserId = $response.id}
            Write-Colored "✅ User created successfully! User ID: $($response.id)" $Colors.Success
        } elseif ($response.message) {
            Write-Colored "✅ $($response.message)" $Colors.Success
        } else {
            Write-Colored "✅ User created!" $Colors.Success
        }
    } else {
        Write-Colored "❌ Failed to create user." $Colors.Error
    }
    
    pause
}

function Invoke-GetMyProfile {
    $response = Invoke-ApiRequest -Method GET -Endpoint "/api/users/me"
    pause
}

function Invoke-UpdateProfile {
    Show-Header
    Write-Colored "UPDATE PROFILE" $Colors.SubHeader
    Write-Host ""
    
    $email = Prompt-Input -Message "New Email (leave empty to skip)"
    $fullName = Prompt-Input -Message "New Full Name (leave empty to skip)"
    
    $body = @{}
    if ($email) { $body.email = $email }
    if ($fullName) { $body.full_name = $fullName }
    
    if ($body.Count -eq 0) {
        Write-Colored "No changes specified!" $Colors.Warning
        pause
        return
    }
    
    $response = Invoke-ApiRequest -Method PUT -Endpoint "/api/users/me" -Body $body
    pause
}

function Invoke-ChangePassword {
    Show-Header
    Write-Colored "CHANGE PASSWORD" $Colors.SubHeader
    Write-Host ""
    
    $current = Prompt-Input -Message "Current Password" -IsPassword $true
    $new = Prompt-Input -Message "New Password" -IsPassword $true
    
    $body = @{
        current_password = $current
        new_password = $new
    }
    
    $response = Invoke-ApiRequest -Method POST -Endpoint "/api/users/me/change-password" -Body $body
    pause
}

function Invoke-Logout {
    $global:AuthToken = $null
    $global:CurrentUser = $null
    Write-Colored "Logged out successfully!" $Colors.Success
    pause
}

# ============================================
# PILOT MANAGEMENT MODULE
# ============================================

function Show-PilotMenu {
    $options = @(
        @{Name="List All Pilots"; Description="GET /api/pilots"},
        @{Name="Create Pilot"; Description="POST /api/pilots"},
        @{Name="Get Pilot Details"; Description="GET /api/pilots/:id"},
        @{Name="Update Pilot"; Description="PUT /api/pilots/:id"},
        @{Name="Delete Pilot"; Description="DELETE /api/pilots/:id"},
        @{Name="Manage User Pilots"; Description="Assign users to pilots"}
    )
    
    do {
        $choice = Show-Menu -Title "PILOT MANAGEMENT" -Options $options
        
        switch ($choice) {
            "1" { Invoke-ListPilots }
            "2" { Invoke-CreatePilot }
            "3" { Invoke-GetPilot }
            "4" { Invoke-UpdatePilot }
            "5" { Invoke-DeletePilot }
            "6" { Show-UserPilotMenu }
            "0" { return }
            default { Write-Colored "Invalid option!" $Colors.Error; pause }
        }
    } while ($true)
}

function Invoke-ListPilots {
    $response = Invoke-ApiRequest -Method GET -Endpoint "/api/pilots"
    pause
}

function Invoke-CreatePilot {
    Show-Header
    Write-Colored "CREATE NEW PILOT" $Colors.SubHeader
    Write-Host ""
    
    $name = Prompt-Input -Message "Pilot Name"
    $description = Prompt-Input -Message "Description"
    $startDate = Prompt-Input -Message "Start Date (YYYY-MM-DD)" -ValidationPattern "^\d{4}-\d{2}-\d{2}$"
    $endDate = Prompt-Input -Message "End Date (YYYY-MM-DD)" -ValidationPattern "^\d{4}-\d{2}-\d{2}$"
    $status = Read-Host "Status (draft/active/closed) [draft]"
    if ([string]::IsNullOrEmpty($status)) { $status = "draft" }
    
    $body = @{
        name = $name
        description = $description
        start_date = $startDate
        end_date = $endDate
        status = $status
    }
    
    $response = Invoke-ApiRequest -Method POST -Endpoint "/api/pilots" -Body $body
    
    if ($response -and $response.data) {
        Save-TestData @{PilotId = $response.data.id}
    }
    
    pause
}

function Invoke-GetPilot {
    $pilotId = Prompt-Input -Message "Pilot ID" -Default $global:TestData.PilotId
    $response = Invoke-ApiRequest -Method GET -Endpoint "/api/pilots/$pilotId"
    pause
}

function Invoke-UpdatePilot {
    $pilotId = Prompt-Input -Message "Pilot ID to update" -Default $global:TestData.PilotId
    
    Show-Header
    Write-Colored "UPDATE PILOT: $pilotId" $Colors.SubHeader
    Write-Host ""
    
    $name = Prompt-Input -Message "New Name (leave empty to skip)"
    $description = Prompt-Input -Message "New Description (leave empty to skip)"
    $status = Read-Host "New Status (draft/active/closed) (leave empty to skip)"
    
    $body = @{}
    if ($name) { $body.name = $name }
    if ($description) { $body.description = $description }
    if ($status) { $body.status = $status }
    
    if ($body.Count -eq 0) {
        Write-Colored "No changes specified!" $Colors.Warning
        pause
        return
    }
    
    $response = Invoke-ApiRequest -Method PUT -Endpoint "/api/pilots/$pilotId" -Body $body
    pause
}

function Invoke-DeletePilot {
    $pilotId = Prompt-Input -Message "Pilot ID to delete" -Default $global:TestData.PilotId
    $confirm = Read-Host "Are you sure? This will soft delete the pilot. (y/n)"
    
    if ($confirm -eq "y") {
        $response = Invoke-ApiRequest -Method DELETE -Endpoint "/api/pilots/$pilotId"
    }
    
    pause
}

function Show-UserPilotMenu {
    $options = @(
        @{Name="Assign User to Pilot"; Description="Add user to pilot"},
        @{Name="Remove User from Pilot"; Description="Remove user from pilot"},
        @{Name="List Users in Pilot"; Description="View all users in pilot"}
    )
    
    do {
        $choice = Show-Menu -Title "USER-PILOT ASSIGNMENTS" -Options $options -BackOption "Back to Pilot Menu"
        
        switch ($choice) {
            "1" { Invoke-AssignUserToPilot }
            "2" { Invoke-RemoveUserFromPilot }
            "3" { Invoke-ListUsersInPilot }
            "0" { return }
            default { Write-Colored "Invalid option!" $Colors.Error; pause }
        }
    } while ($true)
}

function Invoke-AssignUserToPilot {
    $userId = Prompt-Input -Message "User ID" -Default $global:TestData.UserId
    $pilotId = Prompt-Input -Message "Pilot ID" -Default $global:TestData.PilotId
    
    # This would require a custom endpoint or using the user update endpoint
    Write-Colored "Note: Use user update endpoint to assign pilots" $Colors.Info
    pause
}

# ============================================
# ACTIVITY MANAGEMENT MODULE
# ============================================

function Show-ActivityMenu {
    $options = @(
        @{Name="List Activities"; Description="GET /api/activities with filters"},
        @{Name="Assign Activity"; Description="POST /api/activities/assign (coordinator)"},
        @{Name="Get Activity Details"; Description="GET /api/activities/:id"},
        @{Name="Update Activity"; Description="PUT /api/activities/:id"},
        @{Name="Delete Activity"; Description="DELETE /api/activities/:id (coordinator)"},
        @{Name="Activity Approval Flow"; Description="Submit/Approve/Reject activities"},
        @{Name="Activity Templates"; Description="Browse activity templates"},
        @{Name="Manage Photos"; Description="Upload/view activity photos"}
    )
    
    do {
        $choice = Show-Menu -Title "ACTIVITY MANAGEMENT" -Options $options
        
        switch ($choice) {
            "1" { Invoke-ListActivities }
            "2" { Invoke-AssignActivity }
            "3" { Invoke-GetActivity }
            "4" { Invoke-UpdateActivity }
            "5" { Invoke-DeleteActivity }
            "6" { Show-ApprovalMenu }
            "7" { Show-ActivityTemplateMenu }
            "8" { Show-PhotoMenu }
            "0" { return }
            default { Write-Colored "Invalid option!" $Colors.Error; pause }
        }
    } while ($true)
}

function Invoke-ListActivities {
    Show-Header
    Write-Colored "LIST ACTIVITIES WITH FILTERS" $Colors.SubHeader
    Write-Host ""
    
    $filters = @{}
    
    $status = Read-Host "Status filter (draft/pending/in_edit/approved/rejected) (leave empty to skip)"
    if ($status) { $filters.status = $status }
    
    $pilotId = Read-Host "Pilot ID filter (leave empty to skip)"
    if ($pilotId) { $filters.pilot_id = $pilotId }
    
    $schoolId = Read-Host "School ID filter (leave empty to skip)"
    if ($schoolId) { $filters.school_id = $schoolId }
    
    $startDate = Read-Host "Start date (YYYY-MM-DD) (leave empty to skip)"
    if ($startDate) { $filters.start_date = $startDate }
    
    $endDate = Read-Host "End date (YYYY-MM-DD) (leave empty to skip)"
    if ($endDate) { $filters.end_date = $endDate }
    
    $response = Invoke-ApiRequest -Method GET -Endpoint "/api/activities" -QueryParams $filters
    
    if ($response -and $response.data -and $response.data.Count -gt 0) {
        $saveId = Read-Host "Save first activity ID to test data? (y/n)"
        if ($saveId -eq "y") {
            Save-TestData @{ActivityId = $response.data[0].id}
        }
    }
    
    pause
}

function Invoke-AssignActivity {
    Show-Header
    Write-Colored "ASSIGN ACTIVITY TO VOLUNTEER" $Colors.SubHeader
    Write-Host ""
    
    # First get available templates
    $templates = Invoke-ApiRequest -Method GET -Endpoint "/api/activity-templates"
    
    if (-not $templates) {
        Write-Colored "Could not fetch templates!" $Colors.Error
        pause
        return
    }
    
    Write-Colored "Available Templates:" $Colors.Info
    for ($i = 0; $i -lt $templates.Count; $i++) {
        Write-Colored "  $($i+1). $($templates[$i].name)" $Colors.Info
    }
    
    $templateIndex = [int](Read-Host "Select template number") - 1
    if ($templateIndex -lt 0 -or $templateIndex -ge $templates.Count) {
        Write-Colored "Invalid selection!" $Colors.Error
        pause
        return
    }
    
    $templateId = $templates[$templateIndex].id
    
    $volunteerId = Prompt-Input -Message "Volunteer User ID" -Default $global:TestData.UserId
    $schoolId = Prompt-Input -Message "School ID" -Default $global:TestData.SchoolId
    $scheduledDate = Prompt-Input -Message "Scheduled Date (YYYY-MM-DD)" -ValidationPattern "^\d{4}-\d{2}-\d{2}$"
    $description = Read-Host "Description (optional)"
    
    $body = @{
        activity_template_id = $templateId
        volunteer_id = $volunteerId
        school_id = $schoolId
        scheduled_date = $scheduledDate
        description = $description
    }
    
    $response = Invoke-ApiRequest -Method POST -Endpoint "/api/activities/assign" -Body $body
    
    if ($response -and $response.data) {
        Save-TestData @{ActivityId = $response.data.id}
    }
    
    pause
}

function Invoke-GetActivity {
    $activityId = Prompt-Input -Message "Activity ID" -Default $global:TestData.ActivityId
    $response = Invoke-ApiRequest -Method GET -Endpoint "/api/activities/$activityId"
    pause
}

function Invoke-UpdateActivity {
    $activityId = Prompt-Input -Message "Activity ID to update" -Default $global:TestData.ActivityId
    
    Show-Header
    Write-Colored "UPDATE ACTIVITY: $activityId" $Colors.SubHeader
    Write-Host ""
    
    Write-Colored "What would you like to update?" $Colors.Info
    Write-Colored "  1. Basic Info (title, description)" $Colors.Info
    Write-Colored "  2. Completion Details (volunteer use)" $Colors.Info
    Write-Colored "  3. Coordinator Feedback" $Colors.Info
    
    $updateType = Read-Host "Select option"
    
    $body = @{}
    
    switch ($updateType) {
        "1" {
            $title = Read-Host "New Title (leave empty to skip)"
            $description = Read-Host "New Description (leave empty to skip)"
            if ($title) { $body.title = $title }
            if ($description) { $body.description = $description }
        }
        "2" {
            $volunteerNotes = Read-Host "Volunteer Notes (leave empty to skip)"
            $participants = Read-Host "Number of Participants (leave empty to skip)"
            $engagement = Read-Host "Engagement Level (low/medium/high) (leave empty to skip)"
            $actualDate = Read-Host "Actual Date (YYYY-MM-DD) (leave empty to skip)"
            
            if ($volunteerNotes) { $body.volunteer_notes = $volunteerNotes }
            if ($participants) { $body.number_of_participants = [int]$participants }
            if ($engagement) { $body.engagement_level = $engagement }
            if ($actualDate) { $body.actual_date = $actualDate }
        }
        "3" {
            $feedback = Read-Host "Coordinator Feedback"
            if ($feedback) { $body.coordinator_feedback = $feedback }
        }
    }
    
    if ($body.Count -eq 0) {
        Write-Colored "No changes specified!" $Colors.Warning
        pause
        return
    }
    
    $response = Invoke-ApiRequest -Method PUT -Endpoint "/api/activities/$activityId" -Body $body
    pause
}

function Invoke-DeleteActivity {
    $activityId = Prompt-Input -Message "Activity ID to delete" -Default $global:TestData.ActivityId
    $confirm = Read-Host "Are you sure? This will soft delete the activity. (y/n)"
    
    if ($confirm -eq "y") {
        $response = Invoke-ApiRequest -Method DELETE -Endpoint "/api/activities/$activityId"
    }
    
    pause
}

# ============================================
# APPROVAL WORKFLOW MODULE
# ============================================

function Show-ApprovalMenu {
    $options = @(
        @{Name="Submit Activity for Approval"; Description="POST /api/activities/:id/submit"},
        @{Name="Approve Activity"; Description="POST /api/approvals/:id/approve"},
        @{Name="Request Edits"; Description="POST /api/approvals/:id/request-edit"},
        @{Name="Reject Activity"; Description="POST /api/approvals/:id/reject"},
        @{Name="View Approval History"; Description="Check activity approval trail"}
    )
    
    do {
        $choice = Show-Menu -Title "ACTIVITY APPROVAL WORKFLOW" -Options $options
        
        switch ($choice) {
            "1" { Invoke-SubmitForApproval }
            "2" { Invoke-ApproveActivity }
            "3" { Invoke-RequestEdits }
            "4" { Invoke-RejectActivity }
            "5" { Invoke-ViewApprovalHistory }
            "0" { return }
            default { Write-Colored "Invalid option!" $Colors.Error; pause }
        }
    } while ($true)
}

function Invoke-SubmitForApproval {
    $activityId = Prompt-Input -Message "Activity ID to submit" -Default $global:TestData.ActivityId
    $response = Invoke-ApiRequest -Method POST -Endpoint "/api/activities/$activityId/submit"
    pause
}

function Invoke-ApproveActivity {
    $activityId = Prompt-Input -Message "Activity ID to approve" -Default $global:TestData.ActivityId
    $notes = Read-Host "Approval Notes (optional)"
    
    $body = @{}
    if ($notes) { $body.notes = $notes }
    
    $response = Invoke-ApiRequest -Method POST -Endpoint "/api/approvals/$activityId/approve" -Body $body
    pause
}

function Invoke-RequestEdits {
    $activityId = Prompt-Input -Message "Activity ID to request edits" -Default $global:TestData.ActivityId
    $editNotes = Prompt-Input -Message "Edit Notes (required)"
    
    $body = @{
        editNotes = $editNotes
    }
    
    $response = Invoke-ApiRequest -Method POST -Endpoint "/api/approvals/$activityId/request-edit" -Body $body
    pause
}

function Invoke-RejectActivity {
    $activityId = Prompt-Input -Message "Activity ID to reject" -Default $global:TestData.ActivityId
    $rejectionReason = Prompt-Input -Message "Rejection Reason (required)"
    
    $body = @{
        rejectionReason = $rejectionReason
    }
    
    $response = Invoke-ApiRequest -Method POST -Endpoint "/api/approvals/$activityId/reject" -Body $body
    pause
}

function Invoke-ViewApprovalHistory {
    Write-Colored "Note: Use database query or implement endpoint" $Colors.Info
    pause
}

# ============================================
# SCHOOL MANAGEMENT MODULE
# ============================================

function Show-SchoolMenu {
    $options = @(
        @{Name="List Schools"; Description="GET /api/schools"},
        @{Name="Create School"; Description="POST /api/schools"},
        @{Name="Assign User to School"; Description="Link volunteer to school"}
    )
    
    do {
        $choice = Show-Menu -Title "SCHOOL MANAGEMENT" -Options $options
        
        switch ($choice) {
            "1" { Invoke-ListSchools }
            "2" { Invoke-CreateSchool }
            "3" { Invoke-AssignUserToSchool }
            "0" { return }
            default { Write-Colored "Invalid option!" $Colors.Error; pause }
        }
    } while ($true)
}

function Invoke-ListSchools {
    $pilotId = Read-Host "Filter by Pilot ID (leave empty for all)"
    
    $query = @{}
    if ($pilotId) { $query.pilot_id = $pilotId }
    
    $response = Invoke-ApiRequest -Method GET -Endpoint "/api/schools" -QueryParams $query
    
    if ($response -and $response.Count -gt 0) {
        $saveId = Read-Host "Save first school ID to test data? (y/n)"
        if ($saveId -eq "y") {
            Save-TestData @{SchoolId = $response[0].id}
        }
    }
    
    pause
}

function Invoke-CreateSchool {
    Show-Header
    Write-Colored "CREATE NEW SCHOOL" $Colors.SubHeader
    Write-Host ""
    
    $name = Prompt-Input -Message "School Name"
    $province = Read-Host "Province (optional)"
    $district = Read-Host "District (optional)"
    $address = Read-Host "Address (optional)"
    $pilotId = Prompt-Input -Message "Pilot ID" -Default $global:TestData.PilotId
    
    $body = @{
        name = $name
        province = $province
        district = $district
        address = $address
        pilot_id = $pilotId
    }
    
    $response = Invoke-ApiRequest -Method POST -Endpoint "/api/schools" -Body $body
    
    if ($response) {
        Save-TestData @{SchoolId = $response.id}
    }
    
    pause
}

function Invoke-AssignUserToSchool {
    Write-Colored "Note: Use user update endpoint or user_schools table" $Colors.Info
    pause
}

# ============================================
# SURVEY SYSTEM MODULE
# ============================================

function Show-SurveyMenu {
    $options = @(
        @{Name="List Survey Templates"; Description="GET /api/survey-templates"},
        @{Name="Create Survey Template"; Description="POST /api/survey-templates"},
        @{Name="Submit Activity Survey"; Description="POST /api/survey-responses/activity/:id"},
        @{Name="Submit Student Survey"; Description="POST /api/survey-responses/student"},
        @{Name="Submit Volunteer Survey"; Description="POST /api/survey-responses/volunteer"},
        @{Name="View Survey Responses"; Description="GET survey responses"},
        @{Name="Bulk Assign Pre-Survey"; Description="Assign pre-survey to ALL volunteers in pilot"},
        @{Name="Manual Individual Assignment"; Description="Assign survey to specific volunteer"},
        @{Name="Auto-assign on Pilot Join"; Description="Auto-assign when volunteer joins pilot"}
    )
    
    do {
        $choice = Show-Menu -Title "SURVEY SYSTEM" -Options $options
        
        switch ($choice) {
            "1" { Invoke-ListSurveyTemplates }
            "2" { Invoke-CreateSurveyTemplate }
            "3" { Invoke-SubmitActivitySurvey }
            "4" { Invoke-SubmitStudentSurvey }
            "5" { Invoke-SubmitVolunteerSurvey }
            "6" { Show-SurveyResponseMenu }
            "7" { Invoke-AssignPreSurveyToAllVolunteers }
            "8" { Invoke-ManualIndividualAssignment }
            "9" { Invoke-AutoAssignOnJoin }
            "0" { return }
            default { Write-Colored "Invalid option!" $Colors.Error; pause }
        }
    } while ($true)
}
function Invoke-CreateSurveyTemplate {
    Show-Header
    Write-Colored "CREATE SURVEY TEMPLATE" $Colors.SubHeader
    Write-Host ""
    
    $name = Prompt-Input -Message "Template Name"
    $pilotId = Prompt-Input -Message "Pilot ID" -Default $global:TestData.PilotId
    $surveyPeriod = Read-Host "Survey Period (pre_activity/post_activity/mid_pilot/end_pilot)"
    $changeReason = Read-Host "Change Reason (e.g., 'Initial version')"
    
    $body = @{
        name = $name
        pilot_id = $pilotId
        survey_period = $surveyPeriod
        change_reason = $changeReason
    }
    
    # Ask for questions
    $questions = @()
    $addQuestions = Read-Host "Add questions now? (y/n)"
    
    if ($addQuestions -eq "y") {
        $questionCount = 1
        do {
            Write-Colored "`nQuestion #$questionCount" $Colors.SubHeader
            $questionText = Prompt-Input -Message "Question Text"
            $questionType = Read-Host "Question Type (agree_disagree_unsure/scale_1_5/scale_1_10/text/number) [text]"
            if ([string]::IsNullOrEmpty($questionType)) { $questionType = "text" }
            
            $question = @{
                question_text = $questionText
                question_type = $questionType
                order_index = $questionCount
                is_required = $true
            }
            
            $questions += $question
            $questionCount++
            
            $addMore = Read-Host "Add another question? (y/n)"
        } while ($addMore -eq "y")
        
        $body.questions = $questions
    }
    
    $response = Invoke-ApiRequest -Method POST -Endpoint "/api/survey-templates" -Body $body
    pause
}

function Invoke-SubmitActivitySurvey {
    $activityId = Prompt-Input -Message "Activity ID" -Default $global:TestData.ActivityId
    $templateId = Prompt-Input -Message "Survey Template ID" -Default $global:TestData.TemplateId
    
    # In real scenario, you'd fetch template questions first
    Write-Colored "Note: First get template questions, then provide answers" $Colors.Info
    
    # Simulated responses
    $responses = @{
        "question1" = "agree"
        "question2" = 5
        "question3" = "Text response here"
    }
    
    $body = @{
        survey_template_id = $templateId
        total_students = 25
        responses = $responses
    }
    
    $response = Invoke-ApiRequest -Method POST -Endpoint "/api/survey-responses/activity/$activityId" -Body $body
    pause
}

function Invoke-SubmitStudentSurvey {
    $pilotId = Prompt-Input -Message "Pilot ID" -Default $global:TestData.PilotId
    $templateId = Prompt-Input -Message "Survey Template ID" -Default $global:TestData.TemplateId
    
    $responses = @{
        "question1" = @{"agree"=15; "disagree"=5; "unsure"=5}
        "question2" = @{"avg_score"=4.2}
    }
    
    $body = @{
        pilot_id = $pilotId
        survey_template_id = $templateId
        total_students = 25
        responses = $responses
    }
    
    $response = Invoke-ApiRequest -Method POST -Endpoint "/api/survey-responses/student" -Body $body
    pause
}

function Invoke-SubmitVolunteerSurvey {
    $pilotId = Prompt-Input -Message "Pilot ID" -Default $global:TestData.PilotId
    $templateId = Prompt-Input -Message "Survey Template ID" -Default $global:TestData.TemplateId
    
    $responses = @{
        "question1" = "I enjoyed the activity"
        "question2" = 8
    }
    
    $body = @{
        pilot_id = $pilotId
        survey_template_id = $templateId
        responses = $responses
    }
    
    $response = Invoke-ApiRequest -Method POST -Endpoint "/api/survey-responses/volunteer" -Body $body
    pause
}

function Show-SurveyResponseMenu {
    $options = @(
        @{Name="Get Activity Survey Response"; Description="GET /api/survey-responses/activity/:id"},
        @{Name="Get Student Survey Response"; Description="GET /api/survey-responses/student/:id"},
        @{Name="Get Volunteer Survey Response"; Description="GET /api/survey-responses/volunteer/:id"}
    )
    
    do {
        $choice = Show-Menu -Title "VIEW SURVEY RESPONSES" -Options $options
        
        switch ($choice) {
            "1" { 
                $activityId = Prompt-Input -Message "Activity ID" -Default $global:TestData.ActivityId
                Invoke-ApiRequest -Method GET -Endpoint "/api/survey-responses/activity/$activityId"
                pause
            }
            "2" { 
                $responseId = Prompt-Input -Message "Response ID"
                Invoke-ApiRequest -Method GET -Endpoint "/api/survey-responses/student/$responseId"
                pause
            }
            "3" { 
                $responseId = Prompt-Input -Message "Response ID"
                Invoke-ApiRequest -Method GET -Endpoint "/api/survey-responses/volunteer/$responseId"
                pause
            }
            "0" { return }
            default { Write-Colored "Invalid option!" $Colors.Error; pause }
        }
    } while ($true)
}

# ============================================
# PHOTO MANAGEMENT MODULE
# ============================================

function Show-PhotoMenu {
    $options = @(
        @{Name="Get Upload URL"; Description="GET /api/activities/:id/photos/upload-url"},
        @{Name="Register Uploaded Photo"; Description="POST /api/activities/:id/photos"},
        @{Name="List Activity Photos"; Description="GET /api/activities/:id/photos"},
        @{Name="Delete Photo"; Description="DELETE /api/photos/:id"}
    )
    
    do {
        $choice = Show-Menu -Title "PHOTO MANAGEMENT" -Options $options
        
        switch ($choice) {
            "1" { Invoke-GetUploadUrl }
            "2" { Invoke-RegisterPhoto }
            "3" { Invoke-ListActivityPhotos }
            "4" { Invoke-DeletePhoto }
            "0" { return }
            default { Write-Colored "Invalid option!" $Colors.Error; pause }
        }
    } while ($true)
}

function Invoke-GetUploadUrl {
    $activityId = Prompt-Input -Message "Activity ID" -Default $global:TestData.ActivityId
    $response = Invoke-ApiRequest -Method GET -Endpoint "/api/activities/$activityId/photos/upload-url"
    pause
}

function Invoke-RegisterPhoto {
    $activityId = Prompt-Input -Message "Activity ID" -Default $global:TestData.ActivityId
    $fileName = Prompt-Input -Message "File Name (from upload)"
    $caption = Read-Host "Caption (optional)"
    
    $body = @{
        fileName = $fileName
        caption = $caption
    }
    
    $response = Invoke-ApiRequest -Method POST -Endpoint "/api/activities/$activityId/photos" -Body $body
    pause
}

function Invoke-ListActivityPhotos {
    $activityId = Prompt-Input -Message "Activity ID" -Default $global:TestData.ActivityId
    $response = Invoke-ApiRequest -Method GET -Endpoint "/api/activities/$activityId/photos"
    pause
}

function Invoke-DeletePhoto {
    $photoId = Prompt-Input -Message "Photo ID to delete" -Default $global:TestData.PhotoId
    $confirm = Read-Host "Are you sure? (y/n)"
    
    if ($confirm -eq "y") {
        $response = Invoke-ApiRequest -Method DELETE -Endpoint "/api/photos/$photoId"
    }
    
    pause
}

# ============================================
# TEMPLATE MANAGEMENT MODULE
# ============================================

function Show-ActivityTemplateMenu {
    $options = @(
        @{Name="List Activity Templates"; Description="GET /api/activity-templates"},
        @{Name="Get Template Details"; Description="GET /api/activity-templates/:id"}
    )
    
    do {
        $choice = Show-Menu -Title "ACTIVITY TEMPLATES" -Options $options
        
        switch ($choice) {
            "1" { 
                $response = Invoke-ApiRequest -Method GET -Endpoint "/api/activity-templates"
                pause
            }
            "2" { 
                $templateId = Read-Host "Template ID"
                $response = Invoke-ApiRequest -Method GET -Endpoint "/api/activity-templates/$templateId"
                pause
            }
            "0" { return }
            default { Write-Colored "Invalid option!" $Colors.Error; pause }
        }
    } while ($true)
}

# ============================================
# DASHBOARD MODULE
# ============================================

function Show-DashboardMenu {
    $options = @(
        @{Name="Volunteer Dashboard"; Description="GET /api/dashboard/volunteer"},
        @{Name="Coordinator Dashboard"; Description="GET /api/dashboard/coordinator"},
        @{Name="Admin Dashboard"; Description="GET /api/dashboard/admin"}
    )
    
    do {
        $choice = Show-Menu -Title "DASHBOARDS" -Options $options
        
        switch ($choice) {
            "1" { 
                $response = Invoke-ApiRequest -Method GET -Endpoint "/api/dashboard/volunteer"
                pause
            }
            "2" { 
                $response = Invoke-ApiRequest -Method GET -Endpoint "/api/dashboard/coordinator"
                pause
            }
            "3" { 
                $response = Invoke-ApiRequest -Method GET -Endpoint "/api/dashboard/admin"
                pause
            }
            "0" { return }
            default { Write-Colored "Invalid option!" $Colors.Error; pause }
        }
    } while ($true)
}

# ============================================
# EXPORT MODULE
# ============================================

function Show-ExportMenu {
    $options = @(
        @{Name="Export Activities"; Description="GET /api/exports/activities"},
        @{Name="Export Surveys"; Description="GET /api/exports/surveys"}
    )
    
    do {
        $choice = Show-Menu -Title "DATA EXPORT" -Options $options
        
        switch ($choice) {
            "1" { Invoke-ExportActivities }
            "2" { Invoke-ExportSurveys }
            "0" { return }
            default { Write-Colored "Invalid option!" $Colors.Error; pause }
        }
    } while ($true)
}

function Invoke-ExportActivities {
    Show-Header
    Write-Colored "EXPORT ACTIVITIES" $Colors.SubHeader
    Write-Host ""
    
    $pilotId = Read-Host "Pilot ID (leave empty for all)"
    $format = Read-Host "Format (json/csv) [json]"
    if ([string]::IsNullOrEmpty($format)) { $format = "json" }
    $startDate = Read-Host "Start Date (YYYY-MM-DD) (optional)"
    $endDate = Read-Host "End Date (YYYY-MM-DD) (optional)"
    $status = Read-Host "Status filter (optional)"
    
    $query = @{
        format = $format
    }
    
    if ($pilotId) { $query.pilot_id = $pilotId }
    if ($startDate) { $query.start_date = $startDate }
    if ($endDate) { $query.end_date = $endDate }
    if ($status) { $query.status = $status }
    
    $response = Invoke-ApiRequest -Method GET -Endpoint "/api/exports/activities" -QueryParams $query
    
    # For CSV, save to file
    if ($format -eq "csv" -and $response) {
        $filename = "activities_export_$(Get-Date -Format 'yyyyMMdd_HHmmss').csv"
        $response | Out-File $filename
        Write-Colored "CSV saved to $filename" $Colors.Success
    }
    
    pause
}

function Invoke-ExportSurveys {
    Show-Header
    Write-Colored "EXPORT SURVEYS" $Colors.SubHeader
    Write-Host ""
    
    $pilotId = Read-Host "Pilot ID (leave empty for all)"
    $format = Read-Host "Format (json/csv) [json]"
    if ([string]::IsNullOrEmpty($format)) { $format = "json" }
    $surveyType = Read-Host "Type (all/activity/student/volunteer) [all]"
    if ([string]::IsNullOrEmpty($surveyType)) { $surveyType = "all" }
    
    $query = @{
        format = $format
        type = $surveyType
    }
    
    if ($pilotId) { $query.pilot_id = $pilotId }
    
    $response = Invoke-ApiRequest -Method GET -Endpoint "/api/exports/surveys" -QueryParams $query
    
    if ($format -eq "csv" -and $response) {
        $filename = "surveys_export_$(Get-Date -Format 'yyyyMMdd_HHmmss').csv"
        $response | Out-File $filename
        Write-Colored "CSV saved to $filename" $Colors.Success
    }
    
    pause
}

# ============================================
# COMPREHENSIVE TESTING MODULE
# ============================================

function Show-ComprehensiveTests {
    $options = @(
        @{Name="Full User Journey Test"; Description="Complete volunteer workflow"},
        @{Name="Coordinator Workflow Test"; Description="Complete coordinator workflow"},
        @{Name="Admin Workflow Test"; Description="Complete admin workflow"},
        @{Name="CRUD Operations Test"; Description="Test all CRUD endpoints"},
        @{Name="Data Validation Test"; Description="Test validation rules"},
        @{Name="Permission Test"; Description="Test role-based access"}
    )
    
    do {
        $choice = Show-Menu -Title "COMPREHENSIVE TEST SUITES" -Options $options
        
        switch ($choice) {
            "1" { Run-VolunteerJourneyTest }
            "2" { Run-CoordinatorJourneyTest }
            "3" { Run-AdminJourneyTest }
            "4" { Run-CRUDTestSuite }
            "5" { Run-ValidationTestSuite }
            "6" { Run-PermissionTestSuite }
            "0" { return }
            default { Write-Colored "Invalid option!" $Colors.Error; pause }
        }
    } while ($true)
}

function Run-VolunteerJourneyTest {
    Show-Header
    Write-Colored "VOLUNTEER JOURNEY TEST" $Colors.SubHeader
    Write-Host ""
    
    Write-Colored "Step 1: Login as volunteer" $Colors.Info
    pause
    
    Write-Colored "Step 2: View dashboard" $Colors.Info
    $response = Invoke-ApiRequest -Method GET -Endpoint "/api/dashboard/volunteer"
    pause
    
    Write-Colored "Step 3: List assigned activities" $Colors.Info
    $response = Invoke-ApiRequest -Method GET -Endpoint "/api/activities"
    
    if ($response -and $response.data -and $response.data.Count -gt 0) {
        $activityId = $response.data[0].id
        Save-TestData @{ActivityId = $activityId}
        
        Write-Colored "Step 4: View activity details" $Colors.Info
        Invoke-ApiRequest -Method GET -Endpoint "/api/activities/$activityId"
        pause
        
        Write-Colored "Step 5: Update activity with completion details" $Colors.Info
        $body = @{
            volunteer_notes = "Activity completed successfully"
            number_of_participants = 25
            engagement_level = "high"
            actual_date = (Get-Date -Format "yyyy-MM-dd")
        }
        Invoke-ApiRequest -Method PUT -Endpoint "/api/activities/$activityId" -Body $body
        pause
        
        Write-Colored "Step 6: Submit for approval" $Colors.Info
        Invoke-ApiRequest -Method POST -Endpoint "/api/activities/$activityId/submit"
        pause
        
        Write-Colored "Step 7: Submit activity survey" $Colors.Info
        Write-Colored "Note: Requires survey template" $Colors.Warning
        pause
        
        Write-Colored "Step 8: Upload photos (if applicable)" $Colors.Info
        Write-Colored "Note: Requires R2 setup" $Colors.Warning
        
    } else {
        Write-Colored "No activities found for volunteer" $Colors.Warning
    }
    
    Write-Colored "Volunteer journey test completed!" $Colors.Success
    pause
}

function Run-CoordinatorJourneyTest {
    Show-Header
    Write-Colored "COORDINATOR JOURNEY TEST" $Colors.SubHeader
    Write-Host ""
    
    Write-Colored "Note: Login as coordinator first" $Colors.Info
    Write-Colored "This test assumes you have pilot, schools, and volunteers setup" $Colors.Info
    pause
    
    Write-Colored "Step 1: View coordinator dashboard" $Colors.Info
    Invoke-ApiRequest -Method GET -Endpoint "/api/dashboard/coordinator"
    pause
    
    Write-Colored "Step 2: List schools in pilot" $Colors.Info
    Invoke-ApiRequest -Method GET -Endpoint "/api/schools"
    pause
    
    Write-Colored "Step 3: Assign activity to volunteer" $Colors.Info
    Write-Colored "Note: Requires volunteer ID, school ID, and template ID" $Colors.Warning
    pause
    
    Write-Colored "Step 4: Review pending activities" $Colors.Info
    $response = Invoke-ApiRequest -Method GET -Endpoint "/api/activities" -QueryParams @{status = "pending"}
    pause
    
    Write-Colored "Step 5: Approve/Request edits/Reject activity" $Colors.Info
    Write-Colored "Note: Select from pending activities" $Colors.Warning
    pause
    
    Write-Colored "Step 6: Submit student survey" $Colors.Info
    Write-Colored "Note: Requires survey template" $Colors.Warning
    pause
    
    Write-Colored "Step 7: Export data" $Colors.Info
    Invoke-ApiRequest -Method GET -Endpoint "/api/exports/activities"
    pause
    
    Write-Colored "Coordinator journey test completed!" $Colors.Success
    pause
}

function Run-CRUDTestSuite {
    Show-Header
    Write-Colored "CRUD TEST SUITE" $Colors.SubHeader
    Write-Host ""
    
    Write-Colored "Testing Create, Read, Update, Delete operations:" $Colors.Info
    Write-Host ""
    
    # Test 1: User CRUD
    Write-Colored "1. User CRUD Operations" $Colors.SubHeader
    
    # Create test user
    $testUser = @{
        email = "testuser_$(Get-Random)@example.com"
        full_name = "Test User"
        password = "TestPass123"
        role = "volunteer"
    }
    
    Write-Colored "  Creating user..." $Colors.Info
    $createResponse = Invoke-ApiRequest -Method POST -Endpoint "/api/users" -Body $testUser
    
    if ($createResponse -and $createResponse.user) {
        $userId = $createResponse.user.id
        
        # Read user
        Write-Colored "  Reading user..." $Colors.Info
        Invoke-ApiRequest -Method GET -Endpoint "/api/users/$userId"
        
        # Update user
        Write-Colored "  Updating user..." $Colors.Info
        $updateBody = @{full_name = "Updated Test User"}
        Invoke-ApiRequest -Method PUT -Endpoint "/api/users/$userId" -Body $updateBody
        
        # Delete user (soft delete)
        Write-Colored "  Deleting user..." $Colors.Info
        $confirm = Read-Host "Delete test user? (y/n)"
        if ($confirm -eq "y") {
            Invoke-ApiRequest -Method DELETE -Endpoint "/api/users/$userId"
        }
    }
    
    Write-Colored "CRUD test suite completed!" $Colors.Success
    pause
}

# ============================================
# MAIN MENU
# ============================================

function Show-MainMenu {
    $mainOptions = @(
        @{Name="Authentication & Users"; Description="Login, registration, profile management"},
        @{Name="Pilot Management"; Description="Create, view, update pilots (Admin only)"},
        @{Name="School Management"; Description="Manage schools and assignments"},
        @{Name="Activity Management"; Description="Full activity lifecycle"},
        @{Name="Survey System"; Description="Templates and response management"},
        @{Name="Photo Management"; Description="Upload and manage photos"},
        @{Name="Dashboard Views"; Description="Role-specific dashboards"},
        @{Name="Data Export"; Description="Export activities and surveys"},
        @{Name="Comprehensive Tests"; Description="Pre-built test scenarios"},
        @{Name="Configuration"; Description="Settings and data management"}
    )
    
    do {
        $choice = Show-Menu -Title "MAIN MENU" -Options $mainOptions -BackOption $null
        
        switch ($choice) {
            "1" { Show-AuthMenu }
            "2" { Show-PilotMenu }
            "3" { Show-SchoolMenu }
            "4" { Show-ActivityMenu }
            "5" { Show-SurveyMenu }
            "6" { Show-PhotoMenu }
            "7" { Show-DashboardMenu }
            "8" { Show-ExportMenu }
            "9" { Show-ComprehensiveTests }
            "10" { Show-ConfigurationMenu }
            "0" { 
                Write-Colored "Goodbye!" $Colors.Success
                exit 
            }
            default { Write-Colored "Invalid option!" $Colors.Error; pause }
        }
    } while ($true)
}

function Show-ConfigurationMenu {
    $options = @(
        @{Name="Change Base URL"; Description="Current: $global:BaseUrl"},
        @{Name="View Test Data"; Description="Stored IDs for testing"},
        @{Name="Clear Test Data"; Description="Reset stored test data"},
        @{Name="Save Session"; Description="Save current session data"},
        @{Name="Load Session"; Description="Load previous session"}
    )
    
    do {
        $choice = Show-Menu -Title "CONFIGURATION" -Options $options
        
        switch ($choice) {
            "1" { 
                $newUrl = Read-Host "Enter new base URL"
                if ($newUrl) {
                    $global:BaseUrl = $newUrl
                    Write-Colored "Base URL updated to: $global:BaseUrl" $Colors.Success
                }
                pause
            }
            "2" { 
                Write-Colored "STORED TEST DATA:" $Colors.Header
                $global:TestData | Format-Table | Out-String | Write-Host
                pause
            }
            "3" { 
                $confirm = Read-Host "Clear all test data? (y/n)"
                if ($confirm -eq "y") {
                    $global:TestData = @{
                        PilotId = $null
                        ActivityId = $null
                        SchoolId = $null
                        UserId = $null
                        TemplateId = $null
                        SurveyResponseId = $null
                        PhotoId = $null
                    }
                    Write-Colored "Test data cleared!" $Colors.Success
                }
                pause
            }
            "4" { 
                Save-TestData @{}
                Write-Colored "Session saved to test-data.json" $Colors.Success
                pause
            }
            "5" { 
                Load-TestData
                Write-Colored "Session loaded from test-data.json" $Colors.Success
                pause
            }
            "0" { return }
            default { Write-Colored "Invalid option!" $Colors.Error; pause }
        }
    } while ($true)
}

# ============================================
# INITIALIZATION
# ============================================

function Initialize-Tester {
    # Clear screen
    Clear-Host
    
    # Check for saved data
    if (Test-Path "test-data.json") {
        $load = Read-Host "Load previous test session? (y/n)"
        if ($load -eq "y") {
            Load-TestData
        }
    }
    
    # Welcome message
    Write-Colored "=========================================" $Colors.Header
    Write-Colored "EVERGREEN VOLUNTEER PLATFORM API TESTER" $Colors.Header
    Write-Colored "=========================================" $Colors.Header
    Write-Host ""
    Write-Colored "API Base URL: $global:BaseUrl" $Colors.Info
    Write-Colored "Session: $(if($global:AuthToken){"Authenticated"}else{"Not authenticated"})" $Colors.Info
    Write-Host ""
    Write-Colored "Press any key to continue..." $Colors.Prompt
    $null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
    
    # Start main menu
    Show-MainMenu
}

# ============================================
# ENTRY POINT
# ============================================

# Run the tester
Initialize-Tester