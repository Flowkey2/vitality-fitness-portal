from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status
from api.utils import perform_fitness_calculations
from db_manager import db_manager

@api_view(['POST'])
def api_calculate(request):
    """
    POST API endpoint to run fitness calculations.
    Optionally saves the calculations to a user_id if provided.
    """
    data = request.data
    
    # Required fields validation
    required_fields = ['weight_kg', 'height_m', 'age_years', 'gender_num', 'activity_level', 'goal', 'target_body_type']
    missing_fields = [field for field in required_fields if field not in data]
    
    if missing_fields:
        return Response(
            {'error': f"Missing required parameters: {', '.join(missing_fields)}"},
            status=status.HTTP_400_BAD_REQUEST
        )
        
    try:
        # Extract and convert values
        weight_kg = float(data['weight_kg'])
        height_m = float(data['height_m'])
        age_years = int(data['age_years'])
        
        # Gender conversion
        raw_gender = str(data['gender_num']).strip().lower()
        if raw_gender in ['1', '1.0', 'male', 'm', 'man']:
            gender_num = 1
        elif raw_gender in ['0', '0.0', 'female', 'f', 'woman']:
            gender_num = 0
        else:
            try:
                gender_num = int(float(raw_gender))
            except ValueError:
                gender_num = 1  # Default fallback
                
        activity_level = str(data['activity_level']).strip()
        goal = str(data['goal']).strip()
        target_body_type = str(data['target_body_type']).strip()
        
        # Range checks
        if weight_kg <= 0 or height_m <= 0 or age_years <= 0:
            return Response(
                {'error': "Weight, height, and age must be positive numbers."},
                status=status.HTTP_400_BAD_REQUEST
            )
            
    except (ValueError, TypeError) as e:
        return Response(
            {'error': f"Invalid numeric parameter: {str(e)}"},
            status=status.HTTP_400_BAD_REQUEST
        )
        
    # Perform calculations
    results = perform_fitness_calculations(
        weight_kg=weight_kg,
        height_m=height_m,
        age_years=age_years,
        gender_num=gender_num,
        activity_level=activity_level,
        goal=goal,
        target_body_type=target_body_type
    )
    
    # If user_id is provided, save it to the profiles collection
    user_id = data.get('user_id')
    if user_id:
        user_id = str(user_id).strip()
        db_manager.save_data('profiles', user_id, results)
        results['user_id'] = user_id
        
    return Response(results, status=status.HTTP_200_OK)


@api_view(['GET', 'POST'])
def api_profile_detail(request, user_id):
    """
    GET: Retrieve a saved profile.
    POST: Save or update a user profile.
    """
    user_id = str(user_id).strip()
    
    if request.method == 'GET':
        profile = db_manager.get_data('profiles', user_id)
        if profile:
            # Strip _id if it's MongoDB-specific or format it nicely
            if '_id' in profile and db_manager.db_type == 'mongodb':
                profile['_id'] = str(profile['_id'])
            return Response(profile, status=status.HTTP_200_OK)
        return Response(
            {'error': f"Profile not found for user ID: {user_id}"},
            status=status.HTTP_404_NOT_FOUND
        )
        
    elif request.method == 'POST':
        # Can accept raw calculations or user inputs to calculate & save
        data = request.data
        
        # If input parameters are present, run calculations, then save
        required_inputs = ['weight_kg', 'height_m', 'age_years', 'gender_num', 'activity_level', 'goal', 'target_body_type']
        has_all_inputs = all(field in data for field in required_inputs)
        
        if has_all_inputs:
            try:
                weight_kg = float(data['weight_kg'])
                height_m = float(data['height_m'])
                age_years = int(data['age_years'])
                
                raw_gender = str(data['gender_num']).strip().lower()
                if raw_gender in ['1', '1.0', 'male', 'm', 'man']:
                    gender_num = 1
                elif raw_gender in ['0', '0.0', 'female', 'f', 'woman']:
                    gender_num = 0
                else:
                    gender_num = 1
                    
                activity_level = str(data['activity_level']).strip()
                goal = str(data['goal']).strip()
                target_body_type = str(data['target_body_type']).strip()
                
                profile_data = perform_fitness_calculations(
                    weight_kg=weight_kg,
                    height_m=height_m,
                    age_years=age_years,
                    gender_num=gender_num,
                    activity_level=activity_level,
                    goal=goal,
                    target_body_type=target_body_type
                )
            except (ValueError, TypeError) as e:
                return Response(
                    {'error': f"Invalid numeric parameters in data: {str(e)}"},
                    status=status.HTTP_400_BAD_REQUEST
                )
        else:
            # Save whatever dictionary was passed
            profile_data = data
            
        success = db_manager.save_data('profiles', user_id, profile_data)
        if success:
            saved_profile = db_manager.get_data('profiles', user_id)
            if saved_profile and '_id' in saved_profile and db_manager.db_type == 'mongodb':
                saved_profile['_id'] = str(saved_profile['_id'])
            return Response(
                {
                    'message': f"Profile successfully saved for user ID: {user_id}",
                    'profile': saved_profile
                },
                status=status.HTTP_200_OK
            )
        return Response(
            {'error': "Failed to save profile due to a database error."},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['GET'])
def api_profile_list(request):
    """
    GET: List all user profiles.
    """
    profiles = db_manager.list_data('profiles')
    for p in profiles:
        if '_id' in p and db_manager.db_type == 'mongodb':
            p['_id'] = str(p['_id'])
            
    return Response({'profiles': profiles}, status=status.HTTP_200_OK)
