# Evergreen API Interactive Testing Script v1.0
# Manual API Testing Tool
# Author: API Testing Framework

# ============================================
# CONFIGURATION
# ============================================
$BASE_URL = "http://127.0.0.1:8787"

# Global variables
$global:AdminToken = $null
$global:CoordToken = $null
$global:VolToken = $null
$global:TestData = @{
    pilot_id = $null
    school_id = $null
    activity_template_id = $null
    survey_template_id = $null
    activity_id = $null
    photo_id = $null
}

# ============================================
# HELPER FUNCTIONS
# ============================================

function Write-Header($title) {
    Clear-Host
    Write-Host "`n" -NoNewline
    Write-Host "=" * 80 -ForegroundColor Cyan
    Write-Host " $title" -ForegroundColor Cyan
    Write-Host "=" * 80 -ForegroundColor Cyan
    Write-Host ""
}

function Write-Result($success, $message, $data = $null) {
    $emoji = if ($success) { "✅" } else { "❌" }
    $color = if ($success) { "Green" } else { "Red" }
    Write-Host "$emoji $message" -ForegroundColor $color
    if ($data -and $success) {
        Write-Host "   Response:" -ForegroundColor Gray
        $data | ConvertTo-Json -Depth 4 | Write-Host -ForegroundColor DarkGray
    }
    Write-Host ""
}

function Invoke-API {
    param(
        [string]$Method,
        [string]$Endpoint,
        [string]$Token,
        [object]$Body,
        [string]$ContentType = "application/json"
    )
    
    $headers = @{ "Content-Type" = $ContentType }
    if ($Token) { $headers["Authorization"] = "Bearer $Token" }
    
    $uri = "$BASE_URL$Endpoint"
    
    try {
        $params = @{
            Uri = $uri
            Method = $Method
            Headers = $headers
            ErrorAction = "Stop"
        }
        
        if ($Body -and ($Method -eq "POST" -or $Method -eq "PUT")) {
            $jsonBody = $Body | ConvertTo-Json
            $params.Body = $jsonBody
        }
        
        $response = Invoke-RestMethod @params
        return @{ Success = $true; Data = $response }
    }
    catch {
        try {
            $errorContent = $_.ErrorDetails.Message | ConvertFrom-Json
            $errorMessage = $errorContent.error
        }
        catch {
            $errorMessage = $_.Exception.Message
        }
        return @{ Success = $false; Error = $errorMessage }
    }
}

function Read-Input {
    param(
        [string]$Prompt,
        [string]$DefaultValue = "",
        [switch]$Secure,
        [switch]$Required
    )
    
    do {
        if ($Secure) {
            $input = Read-Host -Prompt $Prompt -AsSecureString
            $value = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto(
                [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($input)
            )
        }
        else {
            if ($DefaultValue) {
                $input = Read-Host -Prompt "$Prompt [$DefaultValue]"
                $value = if ($input) { $input } else { $DefaultValue }
            }
            else {
                $value = Read-Host -Prompt $Prompt
            }
        }
        
        if ($Required -and [string]::IsNullOrWhiteSpace($value)) {
            Write-Host "This field is required!" -ForegroundColor Red
        }
        else {
            break
        }
    } while ($true)
    
    return $value
}

function Show-Menu {
    param(
        [string]$Title,
        [array]$Options
    )
    
    Write-Host "`n$Title" -ForegroundColor Yellow
    for ($i = 0; $i -lt $Options.Count; $i++) {
        Write-Host "$($i+1). $($Options[$i])" -ForegroundColor White
    }
    Write-Host "0. Back to Main Menu" -ForegroundColor Gray
    Write-Host ""
    
    do {
        $choice = Read-Host "Select option"
        if ($choice -match '^\d+$' -and [int]$choice -ge 0 -and [int]$choice -le $Options.Count) {
            return [int]$choice
        }
        Write-Host "Invalid choice. Please enter a number between 0 and $($Options.Count)" -ForegroundColor Red
    } while ($true)
}

# ============================================
# TEST MODULES
# ============================================

function Test-AuthModule {
    do {
        Write-Header "🔐 AUTHENTICATION MODULE"
        
        $choice = Show-Menu -Title "Select Test:" -Options @(
            "Login with existing user",
            "Create new user (Admin only)",
            "Get my profile",
            "View current tokens"
        )
        
        switch ($choice) {
            1 {
                Write-Header "Login Test"
                $email = Read-Input -Prompt "Email" -Required
                $password = Read-Input -Prompt "Password" -Secure -Required
                
                $response = Invoke-API -Method POST -Endpoint "/api/auth/login" -Body @{
                    email = $email
                    password = $password
                }
                
                if ($response.Success) {
                    $token = $response.Data.token
                    Write-Result -Success $true -Message "Login successful!" -Data @{token = $token}
                    
                    # Store token based on role
                    $role = $email.Split('@')[0].ToLower()
                    if ($role -eq "admin") { $global:AdminToken = $token }
                    elseif ($role -eq "coordinator") { $global:CoordToken = $token }
                    elseif ($role -eq "volunteer") { $global:VolToken = $token }
                    
                    Write-Host "Token stored!" -ForegroundColor Green
                }
                else {
                    Write-Result -Success $false -Message "Login failed: $($response.Error)"
                }
            }
            2 {
                if (-not $global:AdminToken) {
                    Write-Host "Admin token not found. Please login as admin first." -ForegroundColor Red
                    break
                }
                
                Write-Header "Create New User"
                $userData = @{
                    email = Read-Input -Prompt "Email" -Required
                    full_name = Read-Input -Prompt "Full Name" -Required
                    password = Read-Input -Prompt "Password" -Secure -Required
                    role = Read-Input -Prompt "Role (admin/coordinator/volunteer)" -Required
                    pilot_ids = @(Read-Input -Prompt "Pilot ID" -Required)
                }
                
                $response = Invoke-API -Method POST -Endpoint "/api/users" -Token $global:AdminToken -Body $userData
                Write-Result -Success $response.Success -Message "Create user" -Data $response.Data
            }
            3 {
                Write-Header "Get My Profile"
                $token = Read-Input -Prompt "Enter your token (leave empty to use stored tokens)"
                
                if (-not $token) {
                    Write-Host "Available tokens:" -ForegroundColor Gray
                    if ($global:AdminToken) { Write-Host "  Admin: $($global:AdminToken.Substring(0, 20))..." }
                    if ($global:CoordToken) { Write-Host "  Coordinator: $($global:CoordToken.Substring(0, 20))..." }
                    if ($global:VolToken) { Write-Host "  Volunteer: $($global:VolToken.Substring(0, 20))..." }
                    
                    $role = Read-Input -Prompt "Which role to use? (admin/coordinator/volunteer)"
                    $token = switch ($role) {
                        "admin" { $global:AdminToken }
                        "coordinator" { $global:CoordToken }
                        "volunteer" { $global:VolToken }
                    }
                }
                
                if ($token) {
                    $response = Invoke-API -Method GET -Endpoint "/api/users/me" -Token $token
                    Write-Result -Success $response.Success -Message "Get profile" -Data $response.Data
                }
                else {
                    Write-Host "No token available!" -ForegroundColor Red
                }
            }
            4 {
                Write-Header "Current Tokens"
                Write-Host "Admin Token: " -NoNewline
                if ($global:AdminToken) {
                    Write-Host "✓ Present ($($global:AdminToken.Substring(0, 20))...)" -ForegroundColor Green
                } else { Write-Host "✗ Not set" -ForegroundColor Red }
                
                Write-Host "Coordinator Token: " -NoNewline
                if ($global:CoordToken) {
                    Write-Host "✓ Present ($($global:CoordToken.Substring(0, 20))...)" -ForegroundColor Green
                } else { Write-Host "✗ Not set" -ForegroundColor Red }
                
                Write-Host "Volunteer Token: " -NoNewline
                if ($global:VolToken) {
                    Write-Host "✓ Present ($($global:VolToken.Substring(0, 20))...)" -ForegroundColor Green
                } else { Write-Host "✗ Not set" -ForegroundColor Red }
                
                Write-Host ""
                Write-Host "Test Data:" -ForegroundColor Yellow
                $global:TestData.GetEnumerator() | ForEach-Object {
                    if ($_.Value) {
                        Write-Host "  $($_.Key): $($_.Value)" -ForegroundColor Gray
                    }
                }
            }
            0 { return }
        }
        
        if ($choice -ne 0) {
            Read-Host "`nPress Enter to continue..."
        }
    } while ($choice -ne 0)
}

function Test-TemplateModule {
    do {
        Write-Header "📋 TEMPLATE MODULE"
        
        $choice = Show-Menu -Title "Select Test:" -Options @(
            "List activity templates",
            "Get activity template details",
            "List survey templates",
            "Create survey template",
            "Get survey template details"
        )
        
        switch ($choice) {
            1 {
                Write-Header "List Activity Templates"
                $token = Select-Token -Prompt "Select token to use"
                $response = Invoke-API -Method GET -Endpoint "/api/activity-templates" -Token $token
                
                if ($response.Success -and $response.Data) {
                    Write-Result -Success $true -Message "Found $($response.Data.Count) templates"
                    $response.Data | ForEach-Object {
                        Write-Host "  • $($_.name) (ID: $($_.id))" -ForegroundColor Gray
                    }
                    
                    # Store first template ID for later use
                    if ($response.Data.Count -gt 0 -and -not $global:TestData.activity_template_id) {
                        $global:TestData.activity_template_id = $response.Data[0].id
                        Write-Host "`n  Stored template ID: $($global:TestData.activity_template_id)" -ForegroundColor Green
                    }
                }
                else {
                    Write-Result -Success $false -Message "List templates: $($response.Error)"
                }
            }
            2 {
                Write-Header "Get Activity Template Details"
                $templateId = Read-Input -Prompt "Template ID" -DefaultValue $global:TestData.activity_template_id -Required
                $token = Select-Token -Prompt "Select token to use"
                
                $response = Invoke-API -Method GET -Endpoint "/api/activity-templates/$templateId" -Token $token
                Write-Result -Success $response.Success -Message "Get template" -Data $response.Data
            }
            3 {
                Write-Header "List Survey Templates"
                $token = Select-Token -Prompt "Select token to use"
                $response = Invoke-API -Method GET -Endpoint "/api/survey-templates" -Token $token
                
                if ($response.Success -and $response.Data) {
                    Write-Result -Success $true -Message "Found $($response.Data.Count) survey templates"
                    $response.Data | ForEach-Object {
                        Write-Host "  • $($_.name) (ID: $($_.id), Period: $($_.survey_period))" -ForegroundColor Gray
                    }
                    
                    if ($response.Data.Count -gt 0 -and -not $global:TestData.survey_template_id) {
                        $global:TestData.survey_template_id = $response.Data[0].id
                        Write-Host "`n  Stored survey template ID: $($global:TestData.survey_template_id)" -ForegroundColor Green
                    }
                }
                else {
                    Write-Result -Success $false -Message "List survey templates: $($response.Error)"
                }
            }
            4 {
                Write-Header "Create Survey Template"
                if (-not $global:AdminToken) {
                    Write-Host "Admin token required!" -ForegroundColor Red
                    break
                }
                
                $templateData = @{
                    pilot_id = Read-Input -Prompt "Pilot ID" -DefaultValue "pilot-001" -Required
                    name = Read-Input -Prompt "Template Name" -Required
                    survey_period = Read-Input -Prompt "Survey Period (pre_activity/post_activity)" -Required
                    version = [int](Read-Input -Prompt "Version" -DefaultValue "1")
                    change_reason = Read-Input -Prompt "Change Reason" -DefaultValue "Initial version"
                    questions = @()
                }
                
                # Add questions
                Write-Host "`nAdd questions (leave question text empty to finish):" -ForegroundColor Yellow
                $questionIndex = 1
                do {
                    $qText = Read-Input -Prompt "Question $questionIndex text"
                    if ([string]::IsNullOrWhiteSpace($qText)) { break }
                    
                    $qType = Read-Input -Prompt "Question type (text/scale/choice)" -DefaultValue "text"
                    $question = @{
                        question_text = $qText
                        question_type = $qType
                        order_index = $questionIndex
                        is_required = $true
                    }
                    
                    $templateData.questions += $question
                    $questionIndex++
                } while ($true)
                
                $response = Invoke-API -Method POST -Endpoint "/api/survey-templates" -Token $global:AdminToken -Body $templateData
                if ($response.Success) {
                    $global:TestData.survey_template_id = $response.Data.id
                    Write-Result -Success $true -Message "Survey template created" -Data $response.Data
                }
                else {
                    Write-Result -Success $false -Message "Create survey template: $($response.Error)"
                }
            }
            5 {
                Write-Header "Get Survey Template Details"
                $templateId = Read-Input -Prompt "Template ID" -DefaultValue $global:TestData.survey_template_id
                if (-not $templateId) {
                    Write-Host "No template ID available. Please list templates first." -ForegroundColor Red
                    break
                }
                
                $token = Select-Token -Prompt "Select token to use"
                $response = Invoke-API -Method GET -Endpoint "/api/survey-templates/$templateId" -Token $token
                Write-Result -Success $response.Success -Message "Get survey template" -Data $response.Data
            }
            0 { return }
        }
        
        if ($choice -ne 0) {
            Read-Host "`nPress Enter to continue..."
        }
    } while ($choice -ne 0)
}

function Test-ActivityModule {
    do {
        Write-Header "🎯 ACTIVITY MODULE"
        
        $choice = Show-Menu -Title "Select Test:" -Options @(
            "Assign activity to volunteer",
            "List activities",
            "Get activity details",
            "Update activity",
            "Submit activity for approval",
            "Approve/reject activity",
            "List pending approvals"
        )
        
        switch ($choice) {
            1 {
                Write-Header "Assign Activity"
                if (-not $global:CoordToken) {
                    Write-Host "Coordinator token required!" -ForegroundColor Red
                    break
                }
                
                $activityData = @{
                    pilot_id = Read-Input -Prompt "Pilot ID" -DefaultValue "pilot-001" -Required
                    activity_template_id = Read-Input -Prompt "Activity Template ID" -DefaultValue $global:TestData.activity_template_id -Required
                    school_id = Read-Input -Prompt "School ID" -Required
                    volunteer_id = Read-Input -Prompt "Volunteer Email" -Required
                    scheduled_date = Read-Input -Prompt "Scheduled Date (YYYY-MM-DD)" -Required
                    description = Read-Input -Prompt "Description" -DefaultValue "Test activity assignment"
                    assignment_notes = Read-Input -Prompt "Assignment Notes" -DefaultValue "Testing assignment functionality"
                }
                
                $response = Invoke-API -Method POST -Endpoint "/api/activities/assign" -Token $global:CoordToken -Body $activityData
                if ($response.Success) {
                    $global:TestData.activity_id = $response.Data.data.id
                    Write-Result -Success $true -Message "Activity assigned" -Data $response.Data
                }
                else {
                    Write-Result -Success $false -Message "Assign activity: $($response.Error)"
                }
            }
            2 {
                Write-Header "List Activities"
                $token = Select-Token -Prompt "Select token to use"
                $status = Read-Input -Prompt "Filter by status (optional)"
                
                $endpoint = "/api/activities"
                if ($status) { $endpoint += "?status=$status" }
                
                $response = Invoke-API -Method GET -Endpoint $endpoint -Token $token
                if ($response.Success -and $response.Data.data) {
                    Write-Host "Found $($response.Data.data.Count) activities:" -ForegroundColor Green
                    $response.Data.data | ForEach-Object {
                        Write-Host "  • $($_.description) (ID: $($_.id), Status: $($_.status))" -ForegroundColor Gray
                    }
                }
                else {
                    Write-Result -Success $false -Message "List activities: $($response.Error)"
                }
            }
            3 {
                Write-Header "Get Activity Details"
                $activityId = Read-Input -Prompt "Activity ID" -DefaultValue $global:TestData.activity_id -Required
                $token = Select-Token -Prompt "Select token to use"
                
                $response = Invoke-API -Method GET -Endpoint "/api/activities/$activityId" -Token $token
                Write-Result -Success $response.Success -Message "Get activity" -Data $response.Data
            }
            4 {
                Write-Header "Update Activity"
                $activityId = Read-Input -Prompt "Activity ID" -DefaultValue $global:TestData.activity_id -Required
                $token = Select-Token -Prompt "Select token to use"
                
                $updateData = @{
                    description = Read-Input -Prompt "New Description" -DefaultValue "Updated description"
                    volunteer_notes = Read-Input -Prompt "Volunteer Notes" -DefaultValue "My notes about the activity"
                    number_of_participants = [int](Read-Input -Prompt "Number of Participants" -DefaultValue "15")
                    engagement_level = Read-Input -Prompt "Engagement Level (low/medium/high)" -DefaultValue "medium"
                }
                
                $response = Invoke-API -Method PUT -Endpoint "/api/activities/$activityId" -Token $token -Body $updateData
                Write-Result -Success $response.Success -Message "Update activity" -Data $response.Data
            }
            5 {
                Write-Header "Submit for Approval"
                $activityId = Read-Input -Prompt "Activity ID" -DefaultValue $global:TestData.activity_id -Required
                $token = Select-Token -Prompt "Select token to use"
                
                $response = Invoke-API -Method POST -Endpoint "/api/activities/$activityId/submit" -Token $token
                Write-Result -Success $response.Success -Message "Submit activity" -Data $response.Data
            }
            6 {
                Write-Header "Approve/Reject Activity"
                $activityId = Read-Input -Prompt "Activity ID" -DefaultValue $global:TestData.activity_id -Required
                $action = Read-Input -Prompt "Action (approve/reject)" -Required
                $notes = Read-Input -Prompt "Approval Notes" -DefaultValue "Approved for testing"
                
                $token = $global:CoordToken
                if (-not $token) {
                    Write-Host "Coordinator token required!" -ForegroundColor Red
                    break
                }
                
                $endpoint = "/api/approvals/$activityId/$action"
                $response = Invoke-API -Method POST -Endpoint $endpoint -Token $token -Body @{ notes = $notes }
                Write-Result -Success $response.Success -Message "$action activity" -Data $response.Data
            }
            7 {
                Write-Header "List Pending Approvals"
                if (-not $global:CoordToken) {
                    Write-Host "Coordinator token required!" -ForegroundColor Red
                    break
                }
                
                $response = Invoke-API -Method GET -Endpoint "/api/activities?status=pending" -Token $global:CoordToken
                if ($response.Success -and $response.Data.data) {
                    Write-Host "Found $($response.Data.data.Count) pending activities:" -ForegroundColor Green
                    $response.Data.data | ForEach-Object {
                        Write-Host "  • $($_.description) (ID: $($_.id), Volunteer: $($_.volunteer_email))" -ForegroundColor Gray
                    }
                }
                else {
                    Write-Result -Success $false -Message "List pending activities: $($response.Error)"
                }
            }
            0 { return }
        }
        
        if ($choice -ne 0) {
            Read-Host "`nPress Enter to continue..."
        }
    } while ($choice -ne 0)
}

function Test-SurveyModule {
    do {
        Write-Header "📊 SURVEY MODULE"
        
        $choice = Show-Menu -Title "Select Test:" -Options @(
            "Submit activity survey",
            "Submit student survey",
            "Submit volunteer survey",
            "List survey responses"
        )
        
        switch ($choice) {
            1 {
                Write-Header "Submit Activity Survey"
                $activityId = Read-Input -Prompt "Activity ID" -DefaultValue $global:TestData.activity_id -Required
                $templateId = Read-Input -Prompt "Survey Template ID" -DefaultValue $global:TestData.survey_template_id -Required
                $token = Select-Token -Prompt "Select token to use"
                
                $surveyData = @{
                    survey_template_id = $templateId
                    total_students = [int](Read-Input -Prompt "Total Students" -DefaultValue "15")
                    responses = @{}
                }
                
                # Add responses
                Write-Host "`nAdd survey responses (enter 'done' when finished):" -ForegroundColor Yellow
                do {
                    $key = Read-Input -Prompt "Response key (e.g., question_1)"
                    if ($key -eq "done") { break }
                    $value = Read-Input -Prompt "Response value"
                    $surveyData.responses[$key] = $value
                } while ($true)
                
                $response = Invoke-API -Method POST -Endpoint "/api/survey-responses/activity/$activityId" -Token $token -Body $surveyData
                Write-Result -Success $response.Success -Message "Submit activity survey" -Data $response.Data
            }
            2 {
                Write-Header "Submit Student Survey"
                $templateId = Read-Input -Prompt "Survey Template ID" -DefaultValue $global:TestData.survey_template_id -Required
                $token = Select-Token -Prompt "Select token to use"
                
                $surveyData = @{
                    pilot_id = Read-Input -Prompt "Pilot ID" -DefaultValue "pilot-001" -Required
                    survey_template_id = $templateId
                    total_students = [int](Read-Input -Prompt "Total Students" -DefaultValue "30")
                    activity_id = Read-Input -Prompt "Activity ID (optional)"
                    responses = @{}
                }
                
                # Add responses
                Write-Host "`nAdd student survey responses:" -ForegroundColor Yellow
                do {
                    $key = Read-Input -Prompt "Response key"
                    if ([string]::IsNullOrWhiteSpace($key)) { break }
                    $value = Read-Input -Prompt "Response value"
                    $surveyData.responses[$key] = $value
                } while ($true)
                
                $response = Invoke-API -Method POST -Endpoint "/api/survey-responses/student" -Token $token -Body $surveyData
                Write-Result -Success $response.Success -Message "Submit student survey" -Data $response.Data
            }
            3 {
                Write-Header "Submit Volunteer Survey"
                $templateId = Read-Input -Prompt "Survey Template ID" -DefaultValue $global:TestData.survey_template_id -Required
                $token = Select-Token -Prompt "Select token to use"
                
                $surveyData = @{
                    pilot_id = Read-Input -Prompt "Pilot ID" -DefaultValue "pilot-001" -Required
                    survey_template_id = $templateId
                    responses = @{}
                }
                
                Write-Host "`nAdd volunteer survey responses:" -ForegroundColor Yellow
                do {
                    $key = Read-Input -Prompt "Response key"
                    if ([string]::IsNullOrWhiteSpace($key)) { break }
                    $value = Read-Input -Prompt "Response value"
                    $surveyData.responses[$key] = $value
                } while ($true)
                
                $response = Invoke-API -Method POST -Endpoint "/api/survey-responses/volunteer" -Token $token -Body $surveyData
                Write-Result -Success $response.Success -Message "Submit volunteer survey" -Data $response.Data
            }
            4 {
                Write-Header "List Survey Responses"
                $token = Select-Token -Prompt "Select token to use"
                $type = Read-Input -Prompt "Response type (activity/student/volunteer/all)" -DefaultValue "all"
                
                # Note: You'll need to adjust the endpoint based on your actual API
                $endpoint = "/api/survey-responses"
                if ($type -ne "all") { $endpoint += "?type=$type" }
                
                $response = Invoke-API -Method GET -Endpoint $endpoint -Token $token
                Write-Result -Success $response.Success -Message "List survey responses" -Data $response.Data
            }
            0 { return }
        }
        
        if ($choice -ne 0) {
            Read-Host "`nPress Enter to continue..."
        }
    } while ($choice -ne 0)
}

# ============================================
# UTILITY FUNCTIONS
# ============================================

function Select-Token {
    param([string]$Prompt = "Select token to use")
    
    Write-Host "`n$Prompt" -ForegroundColor Yellow
    $options = @()
    if ($global:AdminToken) { $options += "Admin" }
    if ($global:CoordToken) { $options += "Coordinator" }
    if ($global:VolToken) { $options += "Volunteer" }
    $options += "Custom Token"
    
    for ($i = 0; $i -lt $options.Count; $i++) {
        Write-Host "$($i+1). $($options[$i])" -ForegroundColor White
    }
    
    do {
        $choice = Read-Host "Select token"
        if ($choice -match '^\d+$' -and [int]$choice -ge 1 -and [int]$choice -le $options.Count) {
            $selected = $options[[int]$choice - 1]
            switch ($selected) {
                "Admin" { return $global:AdminToken }
                "Coordinator" { return $global:CoordToken }
                "Volunteer" { return $global:VolToken }
                "Custom Token" { return Read-Input -Prompt "Enter custom token" -Required }
            }
        }
        Write-Host "Invalid choice!" -ForegroundColor Red
    } while ($true)
}

function Show-MainMenu {
    Write-Header "🚀 EVERGREEN API TESTING TOOL"
    Write-Host "Backend URL: $BASE_URL" -ForegroundColor Gray
    
    # Show current tokens
    Write-Host "`nCurrent Tokens:" -ForegroundColor Yellow
    Write-Host "Admin: " -NoNewline
    Write-Host $(if ($global:AdminToken) { "✓" } else { "✗" }) -ForegroundColor $(if ($global:AdminToken) { "Green" } else { "Red" }) -NoNewline
    Write-Host " | Coordinator: " -NoNewline
    Write-Host $(if ($global:CoordToken) { "✓" } else { "✗" }) -ForegroundColor $(if ($global:CoordToken) { "Green" } else { "Red" }) -NoNewline
    Write-Host " | Volunteer: " -NoNewline
    Write-Host $(if ($global:VolToken) { "✓" } else { "✗" }) -ForegroundColor $(if ($global:VolToken) { "Green" } else { "Red" })
    
    $choice = Show-Menu -Title "Select Module:" -Options @(
        "🔐 Authentication & Users",
        "📋 Templates",
        "🎯 Activities",
        "📊 Surveys",
        "📈 Dashboard & Reports",
        "🖼️ Photos",
        "✈️ Pilots",
        "⚙️ Test Data & Config"
    )
    
    return $choice
}

function Test-DashboardModule {
    Write-Header "📈 DASHBOARD MODULE"
    Write-Host "Note: Dashboard endpoints may require specific permissions" -ForegroundColor Yellow
    
    $choice = Show-Menu -Title "Select Test:" -Options @(
        "Volunteer Dashboard",
        "Coordinator Dashboard",
        "Admin Dashboard",
        "Export Activities",
        "Export Surveys"
    )
    
    switch ($choice) {
        1 {
            $token = Select-Token -Prompt "Select token (should be volunteer)"
            $response = Invoke-API -Method GET -Endpoint "/api/dashboard/volunteer" -Token $token
            Write-Result -Success $response.Success -Message "Volunteer dashboard" -Data $response.Data
        }
        2 {
            $token = Select-Token -Prompt "Select token (should be coordinator)"
            $response = Invoke-API -Method GET -Endpoint "/api/dashboard/coordinator" -Token $token
            Write-Result -Success $response.Success -Message "Coordinator dashboard" -Data $response.Data
        }
        3 {
            $token = Select-Token -Prompt "Select token (should be admin)"
            $response = Invoke-API -Method GET -Endpoint "/api/dashboard/admin" -Token $token
            Write-Result -Success $response.Success -Message "Admin dashboard" -Data $response.Data
        }
        4 {
            $token = Select-Token -Prompt "Select token"
            $format = Read-Input -Prompt "Export format (json/csv)" -DefaultValue "json"
            $response = Invoke-API -Method GET -Endpoint "/api/exports/activities?format=$format" -Token $token
            Write-Result -Success $response.Success -Message "Export activities" -Data $response.Data
        }
        5 {
            $token = Select-Token -Prompt "Select token"
            $format = Read-Input -Prompt "Export format (json/csv)" -DefaultValue "csv"
            $type = Read-Input -Prompt "Survey type (all/activity/student/volunteer)" -DefaultValue "all"
            $response = Invoke-API -Method GET -Endpoint "/api/exports/surveys?format=$format&type=$type" -Token $token
            Write-Result -Success $response.Success -Message "Export surveys" -Data $response.Data
        }
    }
    
    Read-Host "`nPress Enter to continue..."
}

function Test-ConfigModule {
    Write-Header "⚙️ TEST DATA & CONFIGURATION"
    
    Write-Host "Current Test Data:" -ForegroundColor Yellow
    $global:TestData.GetEnumerator() | ForEach-Object {
        Write-Host "  $($_.Key.PadRight(20)): $($_.Value)" -ForegroundColor Gray
    }
    
    Write-Host "`nCurrent Tokens:" -ForegroundColor Yellow
    @("Admin", "Coordinator", "Volunteer") | ForEach-Object {
        $tokenVar = "${_}Token"
        $token = Get-Variable -Name "global:$tokenVar" -ValueOnly -ErrorAction SilentlyContinue
        Write-Host "  $($_.PadRight(20)): $(if ($token) { "✓ $($token.Substring(0, [Math]::Min(20, $token.Length)))..." } else { "✗ Not set" })" -ForegroundColor Gray
    }
    
    $choice = Show-Menu -Title "Actions:" -Options @(
        "Clear all tokens",
        "Clear test data",
        "Set custom value",
        "Test backend connection"
    )
    
    switch ($choice) {
        1 {
            $global:AdminToken = $null
            $global:CoordToken = $null
            $global:VolToken = $null
            Write-Host "All tokens cleared!" -ForegroundColor Green
        }
        2 {
            $global:TestData = @{}
            Write-Host "Test data cleared!" -ForegroundColor Green
        }
        3 {
            $key = Read-Input -Prompt "Enter key to set"
            $value = Read-Input -Prompt "Enter value"
            $global:TestData[$key] = $value
            Write-Host "Set $key = $value" -ForegroundColor Green
        }
        4 {
            try {
                $response = Invoke-WebRequest -Uri $BASE_URL -Method GET -ErrorAction Stop
                Write-Host "✓ Backend is reachable (Status: $($response.StatusCode))" -ForegroundColor Green
            }
            catch {
                Write-Host "✗ Cannot connect to backend: $($_.Exception.Message)" -ForegroundColor Red
            }
        }
    }
    
    Read-Host "`nPress Enter to continue..."
}

# ============================================
# MAIN EXECUTION
# ============================================

function Main {
    Write-Host "Evergreen API Interactive Tester" -ForegroundColor Magenta
    Write-Host "Backend URL: $BASE_URL" -ForegroundColor Gray
    Write-Host "Starting at: $(Get-Date -Format 'HH:mm:ss')`n" -ForegroundColor Gray
    
    do {
        $choice = Show-MainMenu
        
        switch ($choice) {
            1 { Test-AuthModule }
            2 { Test-TemplateModule }
            3 { Test-ActivityModule }
            4 { Test-SurveyModule }
            5 { Test-DashboardModule }
            6 { Write-Host "Photo module not implemented yet" -ForegroundColor Yellow; Read-Host "Press Enter..." }
            7 { Write-Host "Pilot module not implemented yet" -ForegroundColor Yellow; Read-Host "Press Enter..." }
            8 { Test-ConfigModule }
            0 { 
                Write-Host "`nGoodbye! Exiting at: $(Get-Date -Format 'HH:mm:ss')" -ForegroundColor Green
                exit 0 
            }
        }
    } while ($true)
}

# Start the interactive tester
Main