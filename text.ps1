function Invoke-AssignPreSurveyToAllVolunteers {
    Show-Header
    Write-Colored "ASSIGN PRE-SURVEY TO ALL VOLUNTEERS IN PILOT" $Colors.SubHeader
    Write-Host ""
    
    # Check if user is logged in and has appropriate role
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
    
    # Check if user has permission
    $userRole = $global:CurrentUser.role
    $allowedRoles = @("admin", "coordinator")
    if ($allowedRoles -notcontains $userRole) {
        Write-Colored "❌ Permission denied! Only admins or coordinators can assign surveys." $Colors.Error
        pause
        return
    }
    
    $pilotId = Prompt-Input -Message "Pilot ID" -Default $global:TestData.PilotId
    
    # First, get all volunteers in the pilot
    Write-Colored "`nFetching volunteers in pilot $pilotId..." $Colors.Info
    
    $query = @{pilot_id = $pilotId}
    $volunteersResponse = Invoke-ApiRequest -Method GET -Endpoint "/api/users" -QueryParams $query
    
    if (-not $volunteersResponse -or -not $volunteersResponse.users) {
        Write-Colored "❌ No volunteers found in this pilot or failed to fetch volunteers." $Colors.Error
        pause
        return
    }
    
    # Filter volunteers only
    $volunteers = $volunteersResponse.users | Where-Object { $_.role -eq "volunteer" }
    
    if ($volunteers.Count -eq 0) {
        Write-Colored "❌ No volunteers found with role 'volunteer' in this pilot." $Colors.Warning
        pause
        return
    }
    
    Write-Colored "✅ Found $($volunteers.Count) volunteer(s) in pilot:" $Colors.Success
    foreach ($volunteer in $volunteers) {
        Write-Colored "   • $($volunteer.full_name) ($($volunteer.email)) - ID: $($volunteer.id)" $Colors.Info
    }
    
    Write-Host ""
    Write-Colored "Step 1: Check if survey template exists..." $Colors.SubHeader
    
    # Get all survey templates for the pilot
    $templatesResponse = Invoke-ApiRequest -Method GET -Endpoint "/api/survey-templates"
    
    if (-not $templatesResponse) {
        Write-Colored "❌ Failed to fetch survey templates." $Colors.Error
        pause
        return
    }
    
    # Find volunteer pre-survey template
    $preSurveyTemplate = $templatesResponse | Where-Object { 
        $_.pilot_id -eq $pilotId -and 
        $_.survey_type -eq "volunteer" -and 
        $_.survey_period -eq "pre_pilot"
    } | Select-Object -First 1
    
    if (-not $preSurveyTemplate) {
        Write-Colored "❌ No volunteer pre-survey template found for this pilot." $Colors.Error
        Write-Colored "   Looking for: survey_type='volunteer', survey_period='pre_pilot', pilot_id='$pilotId'" $Colors.Warning
        
        $createTemplate = Read-Host "Do you want to create a pre-survey template first? (y/n)"
        if ($createTemplate -eq "y") {
            Invoke-CreateSurveyTemplate
            # Re-run after creating template
            Invoke-AssignPreSurveyToAllVolunteers
            return
        } else {
            pause
            return
        }
    }
    
    Write-Colored "✅ Found survey template: $($preSurveyTemplate.name)" $Colors.Success
    Write-Colored "   Template ID: $($preSurveyTemplate.id)" $Colors.Info
    
    Write-Host ""
    Write-Colored "Step 2: Check existing assignments..." $Colors.SubHeader
    
    # Check for existing student survey assignment
    $checkBody = @{pilot_id = $pilotId; survey_template_id = "student_pre_template_001"}
    Write-Colored "Checking for student survey assignment..." $Colors.Info
    
    # Use the bulk-assign-pre endpoint which handles both volunteer and student assignments
    Write-Host ""
    Write-Colored "Step 3: Using bulk assignment endpoint..." $Colors.SubHeader
    
    $confirm = Read-Host "`nAssign pre-survey to all $($volunteers.Count) volunteers in pilot $pilotId? (y/n)"
    if ($confirm -ne "y") {
        Write-Colored "Operation cancelled." $Colors.Warning
        pause
        return
    }
    
    $bulkBody = @{
        pilot_id = $pilotId
    }
    
    Write-Colored "`nSending bulk assignment request..." $Colors.Info
    $response = Invoke-ApiRequest -Method POST -Endpoint "/api/survey-assignments/bulk-assign-pre" -Body $bulkBody
    
    if ($response) {
        Write-Colored "`n✅ BULK ASSIGNMENT COMPLETE" $Colors.Success
        Write-Colored "=================================" $Colors.Success
        Write-Colored "Assigned to new volunteers: $($response.assigned)" $Colors.Info
        Write-Colored "Already assigned (skipped): $($response.already_assigned)" $Colors.Info
        Write-Colored "Errors: $($response.errors)" -Color $(if($response.errors -gt 0){$Colors.Error}else{$Colors.Success})
        
        if ($response.assignments.Count -gt 0) {
            Write-Colored "`nNew Assignment IDs:" $Colors.SubHeader
            foreach ($assignmentId in $response.assignments) {
                Write-Colored "  • $assignmentId" $Colors.Info
            }
        }
        
        if ($response.student_assignments.Count -gt 0) {
            Write-Colored "`nStudent Survey Assignments:" $Colors.SubHeader
            foreach ($assignmentId in $response.student_assignments) {
                Write-Colored "  • $assignmentId" $Colors.Info
            }
        }
        
        Write-Colored "`nDue Date: $($response.due_date)" $Colors.Info
        
        # Save the first assignment ID to test data if available
        if ($response.assignments.Count -gt 0) {
            Save-TestData @{SurveyResponseId = $response.assignments[0]}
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