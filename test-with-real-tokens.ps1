# survey-api-test.ps1
# Comprehensive testing script for Survey Template and Survey Response APIs

# Configuration
$BaseUrl = "http://localhost:8787"
$AuthToken = $null
$TestData = @{}

Write-Host "==============================================" -ForegroundColor Cyan
Write-Host "Survey API Testing Script" -ForegroundColor Cyan
Write-Host "==============================================" -ForegroundColor Cyan
Write-Host ""

function Show-Menu {
    param(
        [string]$Title = 'Survey API Test Menu'
    )
    Clear-Host
    Write-Host "================ $Title ================" -ForegroundColor Yellow
    
    Write-Host "1:  Login and Get Token" -ForegroundColor Green
    Write-Host "2:  Test Survey Template APIs" -ForegroundColor Cyan
    Write-Host "3:  Test Survey Response APIs" -ForegroundColor Cyan
    Write-Host "4:  Run All Tests" -ForegroundColor Magenta
    Write-Host "5:  Clear Test Data" -ForegroundColor Red
    Write-Host "Q:  Quit" -ForegroundColor Red
    
    Write-Host "`nCurrent Status:" -ForegroundColor Gray
    Write-Host "  Token: $(if ($AuthToken) { "✓ Set" } else { "✗ Not set" })" -ForegroundColor Gray
    Write-Host "  Base URL: $BaseUrl" -ForegroundColor Gray
}

function Invoke-ApiRequest {
    param(
        [string]$Method,
        [string]$Endpoint,
        [string]$Body,
        [string]$Token,
        [switch]$NoAuth
    )
    
    $headers = @{
        "Content-Type" = "application/json"
    }
    
    if ($Token -and -not $NoAuth) {
        $headers["Authorization"] = "Bearer $Token"
    }
    
    try {
        $uri = "$BaseUrl$Endpoint"
        Write-Host "`n[$Method] $uri" -ForegroundColor Gray
        
        if ($Body) {
            Write-Host "Request Body:" -ForegroundColor DarkGray
            Write-Host $Body -ForegroundColor DarkGray
        }
        
        if ($Method -eq "GET") {
            $response = Invoke-RestMethod -Uri $uri -Method $Method -Headers $headers
        } else {
            $response = Invoke-RestMethod -Uri $uri -Method $Method -Headers $headers -Body $Body
        }
        
        Write-Host "Response:" -ForegroundColor Green
        $response | ConvertTo-Json -Depth 10 | Write-Host -ForegroundColor Green
        
        return $response
        
    } catch {
        Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
        if ($_.Exception.Response) {
            $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
            $reader.BaseStream.Position = 0
            $reader.DiscardBufferedData()
            $responseBody = $reader.ReadToEnd()
            Write-Host "Response: $responseBody" -ForegroundColor Red
        }
        return $null
    }
}

function Login-User {
    param(
        [string]$Email,
        [string]$Password
    )
    
    $body = @{
        email = $Email
        password = $Password
    } | ConvertTo-Json
    
    $response = Invoke-RestMethod -Uri "$BaseUrl/api/auth/login" -Method POST -Body $body -Headers @{"Content-Type" = "application/json"} -ErrorAction SilentlyContinue
    
    if ($response -and $response.token) {
        $script:AuthToken = $response.token
        Write-Host "Login successful! Token saved." -ForegroundColor Green
        return $response.user
    } else {
        Write-Host "Login failed!" -ForegroundColor Red
        return $null
    }
}

function Test-GetSurveyTemplates {
    Write-Host "`n=== Testing GET /api/survey-templates ===" -ForegroundColor Yellow
    
    if (-not $AuthToken) {
        Write-Host "Error: No authentication token. Please login first." -ForegroundColor Red
        return
    }
    
    $response = Invoke-ApiRequest -Method GET -Endpoint "/api/survey-templates" -Token $AuthToken
    
    if ($response) {
        Write-Host "✓ Successfully retrieved survey templates" -ForegroundColor Green
        $script:TestData.templates = $response
        return $response
    }
}

function Test-GetSurveyTemplatesByType {
    param([string]$SurveyType)
    
    Write-Host "`n=== Testing GET /api/survey-templates/type/$SurveyType ===" -ForegroundColor Yellow
    
    if (-not $AuthToken) {
        Write-Host "Error: No authentication token. Please login first." -ForegroundColor Red
        return
    }
    
    $response = Invoke-ApiRequest -Method GET -Endpoint "/api/survey-templates/type/$SurveyType" -Token $AuthToken
    
    if ($response) {
        Write-Host "✓ Successfully retrieved $SurveyType survey templates" -ForegroundColor Green
        return $response
    }
}

function Test-GetSurveyTemplateById {
    param([string]$TemplateId)
    
    Write-Host "`n=== Testing GET /api/survey-templates/$TemplateId ===" -ForegroundColor Yellow
    
    if (-not $AuthToken) {
        Write-Host "Error: No authentication token. Please login first." -ForegroundColor Red
        return
    }
    
    $response = Invoke-ApiRequest -Method GET -Endpoint "/api/survey-templates/$TemplateId" -Token $AuthToken
    
    if ($response) {
        Write-Host "✓ Successfully retrieved survey template" -ForegroundColor Green
        return $response
    }
}

function Test-CreateSurveyTemplate {
    param([hashtable]$TemplateData)
    
    Write-Host "`n=== Testing POST /api/survey-templates ===" -ForegroundColor Yellow
    
    if (-not $AuthToken) {
        Write-Host "Error: No authentication token. Please login first." -ForegroundColor Red
        return
    }
    
    $body = $TemplateData | ConvertTo-Json -Depth 5
    $response = Invoke-ApiRequest -Method POST -Endpoint "/api/survey-templates" -Body $body -Token $AuthToken
    
    if ($response) {
        Write-Host "✓ Successfully created survey template" -ForegroundColor Green
        $script:TestData.createdTemplate = $response
        return $response
    }
}

function Test-GetTemplateForAnswering {
    param([string]$TemplateId)
    
    Write-Host "`n=== Testing GET /api/survey-templates/answer/$TemplateId ===" -ForegroundColor Yellow
    
    if (-not $AuthToken) {
        Write-Host "Error: No authentication token. Please login first." -ForegroundColor Red
        return
    }
    
    $response = Invoke-ApiRequest -Method GET -Endpoint "/api/survey-templates/answer/$TemplateId" -Token $AuthToken
    
    if ($response) {
        Write-Host "✓ Successfully retrieved template for answering" -ForegroundColor Green
        return $response
    }
}

function Test-SubmitVolunteerSurvey {
    param([hashtable]$SurveyData)
    
    Write-Host "`n=== Testing POST /api/survey-responses/volunteer ===" -ForegroundColor Yellow
    
    if (-not $AuthToken) {
        Write-Host "Error: No authentication token. Please login first." -ForegroundColor Red
        return
    }
    
    $body = $SurveyData | ConvertTo-Json -Depth 5
    $response = Invoke-ApiRequest -Method POST -Endpoint "/api/survey-responses/volunteer" -Body $body -Token $AuthToken
    
    if ($response) {
        Write-Host "✓ Successfully submitted volunteer survey" -ForegroundColor Green
        $script:TestData.volunteerResponse = $response
        return $response
    }
}

function Test-SubmitStudentSurvey {
    param([hashtable]$SurveyData)
    
    Write-Host "`n=== Testing POST /api/survey-responses/student ===" -ForegroundColor Yellow
    
    if (-not $AuthToken) {
        Write-Host "Error: No authentication token. Please login first." -ForegroundColor Red
        return
    }
    
    $body = $SurveyData | ConvertTo-Json -Depth 5
    $response = Invoke-ApiRequest -Method POST -Endpoint "/api/survey-responses/student" -Body $body -Token $AuthToken
    
    if ($response) {
        Write-Host "✓ Successfully submitted student survey" -ForegroundColor Green
        $script:TestData.studentResponse = $response
        return $response
    }
}

function Test-SubmitActivitySurvey {
    param([string]$ActivityId, [hashtable]$SurveyData)
    
    Write-Host "`n=== Testing POST /api/survey-responses/activity/$ActivityId ===" -ForegroundColor Yellow
    
    if (-not $AuthToken) {
        Write-Host "Error: No authentication token. Please login first." -ForegroundColor Red
        return
    }
    
    $body = $SurveyData | ConvertTo-Json -Depth 5
    $response = Invoke-ApiRequest -Method POST -Endpoint "/api/survey-responses/activity/$ActivityId" -Body $body -Token $AuthToken
    
    if ($response) {
        Write-Host "✓ Successfully submitted activity survey" -ForegroundColor Green
        $script:TestData.activityResponse = $response
        return $response
    }
}

function Test-SurveyTemplateApis {
    Clear-Host
    Write-Host "=== Survey Template API Tests ===" -ForegroundColor Cyan
    
    Write-Host "`nChoose test:" -ForegroundColor Yellow
    Write-Host "1: Get all survey templates" -ForegroundColor Green
    Write-Host "2: Get templates by type" -ForegroundColor Green
    Write-Host "3: Get specific template by ID" -ForegroundColor Green
    Write-Host "4: Create new survey template (Admin only)" -ForegroundColor Green
    Write-Host "5: Get template for answering" -ForegroundColor Green
    Write-Host "6: Run all template tests" -ForegroundColor Magenta
    Write-Host "B: Back to main menu" -ForegroundColor Red
    
    $choice = Read-Host "`nEnter your choice"
    
    switch ($choice) {
        '1' {
            Test-GetSurveyTemplates
            Pause
        }
        '2' {
            $surveyType = Read-Host "Enter survey type (student/volunteer/activity_monitoring)"
            Test-GetSurveyTemplatesByType -SurveyType $surveyType
            Pause
        }
        '3' {
            $templateId = Read-Host "Enter template ID"
            Test-GetSurveyTemplateById -TemplateId $templateId
            Pause
        }
        '4' {
            Write-Host "`nCreating new survey template..." -ForegroundColor Yellow
            
            $templateData = @{
                pilot_id = Read-Host "Enter pilot ID"
                name = Read-Host "Enter template name"
                survey_type = Read-Host "Enter survey type (student/volunteer/activity_monitoring)"
                survey_period = Read-Host "Enter survey period (pre_activity/post_activity/mid_pilot/end_pilot)"
                version = Read-Host "Enter version (press Enter for 1)"
                change_reason = Read-Host "Enter change reason (press Enter for 'Initial version')"
                questions = @()
            }
            
            if ([string]::IsNullOrEmpty($templateData.version)) { $templateData.version = 1 }
            if ([string]::IsNullOrEmpty($templateData.change_reason)) { $templateData.change_reason = "Initial version" }
            
            # Ask if user wants to add questions
            $addQuestions = Read-Host "Add questions? (y/n)"
            while ($addQuestions -eq 'y') {
               $question = @{
    question_text = Read-Host "Enter question text"
    question_type = Read-Host "Enter question type (text/number/choice/rating/checkbox/radio/scale_1_5/scale_1_10/agree_disagree_unsure)"
    order_index = [int](Read-Host "Enter order index")
    is_required = (Read-Host "Is required? (true/false)") -eq 'true'
}
                
                $templateData.questions += $question
                $addQuestions = Read-Host "Add another question? (y/n)"
            }
            
            Test-CreateSurveyTemplate -TemplateData $templateData
            Pause
        }
        '5' {
            $templateId = Read-Host "Enter template ID"
            Test-GetTemplateForAnswering -TemplateId $templateId
            Pause
        }
        '6' {
            Run-AllTemplateTests
            Pause
        }
        'B' { return }
        default {
            Write-Host "Invalid choice" -ForegroundColor Red
            Pause
        }
    }
}

function Test-SurveyResponseApis {
    Clear-Host
    Write-Host "=== Survey Response API Tests ===" -ForegroundColor Cyan
    
    Write-Host "`nChoose test:" -ForegroundColor Yellow
    Write-Host "1: Submit volunteer survey" -ForegroundColor Green
    Write-Host "2: Submit student survey" -ForegroundColor Green
    Write-Host "3: Submit activity survey" -ForegroundColor Green
    Write-Host "4: Run all response tests" -ForegroundColor Magenta
    Write-Host "B: Back to main menu" -ForegroundColor Red
    
    $choice = Read-Host "`nEnter your choice"
    
    switch ($choice) {
        '1' {
            Write-Host "`nSubmitting volunteer survey..." -ForegroundColor Yellow
            
            $surveyData = @{
                pilot_id = Read-Host "Enter pilot ID"
                survey_template_id = Read-Host "Enter survey template ID"
                responses = @{}
            }
            
            # Add some sample responses
            $addResponses = Read-Host "Add responses? (y/n)"
            while ($addResponses -eq 'y') {
                $questionId = Read-Host "Enter question ID"
                $answer = Read-Host "Enter answer"
                $surveyData.responses[$questionId] = $answer
                $addResponses = Read-Host "Add another response? (y/n)"
            }
            
            Test-SubmitVolunteerSurvey -SurveyData $surveyData
            Pause
        }
        '2' {
            Write-Host "`nSubmitting student survey..." -ForegroundColor Yellow
            
            $surveyData = @{
                pilot_id = Read-Host "Enter pilot ID"
                survey_template_id = Read-Host "Enter survey template ID"
                total_students = [int](Read-Host "Enter total number of students")
                responses = @{}
            }
            
            # Ask for activity_id (optional)
            $activityId = Read-Host "Enter activity ID (press Enter to skip)"
            if (-not [string]::IsNullOrEmpty($activityId)) {
                $surveyData.activity_id = $activityId
            }
            
            # Add some sample responses
            $addResponses = Read-Host "Add responses? (y/n)"
            while ($addResponses -eq 'y') {
                $questionId = Read-Host "Enter question ID"
                $answer = Read-Host "Enter answer"
                $surveyData.responses[$questionId] = $answer
                $addResponses = Read-Host "Add another response? (y/n)"
            }
            
            Test-SubmitStudentSurvey -SurveyData $surveyData
            Pause
        }
        '3' {
            Write-Host "`nSubmitting activity survey..." -ForegroundColor Yellow
            
            $activityId = Read-Host "Enter activity ID"
            
            $surveyData = @{
                survey_template_id = Read-Host "Enter survey template ID"
                total_students = [int](Read-Host "Enter total number of students")
                responses = @{}
            }
            
            # Add some sample responses
            $addResponses = Read-Host "Add responses? (y/n)"
            while ($addResponses -eq 'y') {
                $questionId = Read-Host "Enter question ID"
                $answer = Read-Host "Enter answer"
                $surveyData.responses[$questionId] = $answer
                $addResponses = Read-Host "Add another response? (y/n)"
            }
            
            Test-SubmitActivitySurvey -ActivityId $activityId -SurveyData $surveyData
            Pause
        }
        '4' {
            Run-AllResponseTests
            Pause
        }
        'B' { return }
        default {
            Write-Host "Invalid choice" -ForegroundColor Red
            Pause
        }
    }
}

function Run-AllTemplateTests {
    Write-Host "`n=== Running All Template Tests ===" -ForegroundColor Magenta
    
    # Test 1: Get all templates
    Write-Host "`n[Test 1] Getting all survey templates..." -ForegroundColor Cyan
    Test-GetSurveyTemplates
    
    if ($TestData.templates -and $TestData.templates.Count -gt 0) {
        $sampleTemplate = $TestData.templates[0]
        
        # Test 2: Get template by ID
        Write-Host "`n[Test 2] Getting template by ID..." -ForegroundColor Cyan
        Test-GetSurveyTemplateById -TemplateId $sampleTemplate.id
        
        # Test 3: Get template for answering
        Write-Host "`n[Test 3] Getting template for answering..." -ForegroundColor Cyan
        Test-GetTemplateForAnswering -TemplateId $sampleTemplate.id
        
        # Test 4: Get templates by type
        Write-Host "`n[Test 4] Getting templates by type..." -ForegroundColor Cyan
        Test-GetSurveyTemplatesByType -SurveyType $sampleTemplate.survey_type
    } else {
        Write-Host "No templates found to run further tests." -ForegroundColor Yellow
    }
    
    Write-Host "`n✓ All template tests completed!" -ForegroundColor Green
}

function Run-AllResponseTests {
    Write-Host "`n=== Running All Response Tests ===" -ForegroundColor Magenta
    Write-Host "Note: You need to have created templates and activities first." -ForegroundColor Yellow
    Write-Host ""
    
    $runVolunteerTest = Read-Host "Run volunteer survey test? (y/n)"
    if ($runVolunteerTest -eq 'y') {
        Write-Host "`n[Test 1] Volunteer Survey Submission..." -ForegroundColor Cyan
        
        $surveyData = @{
            pilot_id = Read-Host "Enter pilot ID for volunteer survey"
            survey_template_id = Read-Host "Enter volunteer survey template ID"
            responses = @{
                "q1" = "Sample volunteer response"
                "q2" = 4
            }
        }
        
        Test-SubmitVolunteerSurvey -SurveyData $surveyData
    }
    
    $runStudentTest = Read-Host "Run student survey test? (y/n)"
    if ($runStudentTest -eq 'y') {
        Write-Host "`n[Test 2] Student Survey Submission..." -ForegroundColor Cyan
        
        $surveyData = @{
            pilot_id = Read-Host "Enter pilot ID for student survey"
            survey_template_id = Read-Host "Enter student survey template ID"
            total_students = 25
            responses = @{
                "sq1" = "Aggregated student response"
                "sq2" = 85
            }
        }
        
        Test-SubmitStudentSurvey -SurveyData $surveyData
    }
    
    $runActivityTest = Read-Host "Run activity survey test? (y/n)"
    if ($runActivityTest -eq 'y') {
        Write-Host "`n[Test 3] Activity Survey Submission..." -ForegroundColor Cyan
        
        $activityId = Read-Host "Enter activity ID"
        $surveyData = @{
            survey_template_id = Read-Host "Enter activity monitoring template ID"
            total_students = 30
            responses = @{
                "aq1" = "Activity monitoring response"
                "aq2" = "Good engagement"
            }
        }
        
        Test-SubmitActivitySurvey -ActivityId $activityId -SurveyData $surveyData
    }
    
    Write-Host "`n✓ All response tests completed!" -ForegroundColor Green
}

function Run-AllTests {
    Clear-Host
    Write-Host "=== Running Comprehensive API Tests ===" -ForegroundColor Magenta
    
    # First ensure we're logged in
    if (-not $AuthToken) {
        Write-Host "You need to login first!" -ForegroundColor Red
        $email = Read-Host "Enter email"
        $password = Read-Host "Enter password" -AsSecureString
        $plainPassword = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto([System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($password))
        
        $user = Login-User -Email $email -Password $plainPassword
        if (-not $user) {
            Write-Host "Cannot run tests without authentication." -ForegroundColor Red
            return
        }
    }
    
    Write-Host "`n[Phase 1] Testing Survey Template APIs..." -ForegroundColor Yellow
    Run-AllTemplateTests
    
    Write-Host "`n[Phase 2] Testing Survey Response APIs..." -ForegroundColor Yellow
    Run-AllResponseTests
    
    Write-Host "`n==============================================" -ForegroundColor Green
    Write-Host "✓ COMPREHENSIVE TESTING COMPLETED!" -ForegroundColor Green
    Write-Host "==============================================" -ForegroundColor Green
}

function Clear-TestData {
    $script:AuthToken = $null
    $script:TestData = @{}
    Write-Host "Test data cleared!" -ForegroundColor Green
}

# Main script execution
do {
    Show-Menu
    $selection = Read-Host "`nPlease make a selection"
    
    switch ($selection) {
        '1' {
            Clear-Host
            Write-Host "=== User Login ===" -ForegroundColor Cyan
            $email = Read-Host "Enter email"
            $password = Read-Host "Enter password" -AsSecureString
            $plainPassword = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto([System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($password))
            
            $user = Login-User -Email $email -Password $plainPassword
            if ($user) {
                Write-Host "`nLogged in as:" -ForegroundColor Green
                Write-Host "  User ID: $($user.id)" -ForegroundColor Gray
                Write-Host "  Name: $($user.full_name)" -ForegroundColor Gray
                Write-Host "  Roles: $($user.roles -join ', ')" -ForegroundColor Gray
                Write-Host "  Pilot: $($user.pilot_name)" -ForegroundColor Gray
            }
            Pause
        }
        '2' {
            Test-SurveyTemplateApis
        }
        '3' {
            Test-SurveyResponseApis
        }
        '4' {
            Run-AllTests
            Pause
        }
        '5' {
            Clear-TestData
            Pause
        }
        'Q' {
            Write-Host "Goodbye!" -ForegroundColor Green
            return
        }
        default {
            Write-Host "Invalid selection. Please try again." -ForegroundColor Red
            Pause
        }
    }
} while ($true)