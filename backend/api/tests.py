from django.test import TestCase
from django.urls import reverse
from rest_framework import status
from api.utils import (
    calculate_bmi, calculate_body_fat, calculate_bmr,
    calculate_tdee, calculate_caloric_target, calculate_macros,
    get_body_condition_feedback
)
from db_manager import db_manager

class FitnessCalculationsTests(TestCase):
    def test_calculate_bmi(self):
        # Weight 70kg, Height 1.75m -> BMI = 70 / 1.75^2 = 22.86
        self.assertEqual(calculate_bmi(70, 1.75), 22.86)
        # Handle height in cm (175cm should be treated as meters if height_m > 3)
        self.assertEqual(calculate_bmi(70, 175), 22.86)
        # Handle zero height
        self.assertEqual(calculate_bmi(70, 0), 0.0)

    def test_calculate_body_fat(self):
        # Male, age 30, BMI 22.86
        # BF = (1.20 * 22.86) + (0.23 * 30) - (16.2 * 1) - 5.4 = 27.432 + 6.9 - 16.2 - 5.4 = 12.73
        bf_male = calculate_body_fat(22.86, 30, 1)
        self.assertAlmostEqual(bf_male, 12.73, places=1)

        # Female, age 30, BMI 22.86
        # BF = (1.20 * 22.86) + (0.23 * 30) - (16.2 * 0) - 5.4 = 27.432 + 6.9 - 5.4 = 28.93
        bf_female = calculate_body_fat(22.86, 30, 0)
        self.assertAlmostEqual(bf_female, 28.93, places=1)

    def test_calculate_bmr(self):
        # Male, 70kg, 1.75m (175cm), 30 years old
        # BMR = 88.362 + (13.397 * 70) + (4.799 * 175) - (5.677 * 30)
        # BMR = 88.362 + 937.79 + 839.825 - 170.31 = 1695.667
        bmr_male = calculate_bmr(70, 1.75, 30, 1)
        self.assertAlmostEqual(bmr_male, 1695.67, places=1)

        # Female, 60kg, 1.65m (165cm), 25 years old
        # BMR = 447.593 + (9.247 * 60) + (3.098 * 165) - (4.330 * 25)
        # BMR = 447.593 + 554.82 + 511.17 - 108.25 = 1405.333
        bmr_female = calculate_bmr(60, 1.65, 25, 0)
        self.assertAlmostEqual(bmr_female, 1405.33, places=1)

    def test_calculate_tdee(self):
        bmr = 1500.0
        # Sedentary (1.2)
        self.assertEqual(calculate_tdee(bmr, 'sedentary'), 1800.0)
        # Lightly active (1.375)
        self.assertEqual(calculate_tdee(bmr, 'lightly'), 2062.5)
        # Moderate (1.55)
        self.assertEqual(calculate_tdee(bmr, 'moderate'), 2325.0)
        # Active (1.725)
        self.assertEqual(calculate_tdee(bmr, 'active'), 2587.5)
        # Extra (1.9)
        self.assertEqual(calculate_tdee(bmr, 'extra'), 2850.0)

    def test_calculate_caloric_target(self):
        tdee = 2000.0
        # Weight loss
        self.assertEqual(calculate_caloric_target(tdee, 'weight loss'), 1500.0)
        # Muscle gain
        self.assertEqual(calculate_caloric_target(tdee, 'muscle gain'), 2300.0)
        # Maintenance
        self.assertEqual(calculate_caloric_target(tdee, 'maintenance'), 2000.0)

    def test_calculate_macros(self):
        caloric_target = 2000.0
        
        # Muscle gain -> High protein (40% P, 30% C, 30% F)
        # P = 2000 * 0.4 / 4 = 200g
        # C = 2000 * 0.3 / 4 = 150g
        # F = 2000 * 0.3 / 9 = 66.7g
        mg_macros = calculate_macros(caloric_target, 'muscle gain')
        self.assertEqual(mg_macros['protein_pct'], 40)
        self.assertEqual(mg_macros['protein_grams'], 200.0)
        self.assertEqual(mg_macros['carb_grams'], 150.0)
        self.assertAlmostEqual(mg_macros['fat_grams'], 66.7, places=1)

        # Weight loss -> Low carb (40% P, 20% C, 40% F)
        # P = 2000 * 0.4 / 4 = 200g
        # C = 2000 * 0.2 / 4 = 100g
        # F = 2000 * 0.4 / 9 = 88.9g
        wl_macros = calculate_macros(caloric_target, 'weight loss')
        self.assertEqual(wl_macros['carb_pct'], 20)
        self.assertEqual(wl_macros['carb_grams'], 100.0)
        self.assertAlmostEqual(wl_macros['fat_grams'], 88.9, places=1)

        # Maintenance -> Balanced (30% P, 40% C, 30% F)
        # P = 2000 * 0.3 / 4 = 150g
        # C = 2000 * 0.4 / 4 = 200g
        # F = 2000 * 0.3 / 9 = 66.7g
        m_macros = calculate_macros(caloric_target, 'maintenance')
        self.assertEqual(m_macros['protein_pct'], 30)
        self.assertEqual(m_macros['protein_grams'], 150.0)
        self.assertEqual(m_macros['carb_grams'], 200.0)

    def test_encouraging_feedback(self):
        feedback = get_body_condition_feedback(32.5, 35.0, 0)
        # Check that negative words like "obese" or "bad condition" are not used
        self.assertNotIn("obese", feedback['bmi_analysis'].lower())
        self.assertNotIn("bad condition", feedback['bmi_analysis'].lower())
        self.assertIn("primed for metabolic optimization", feedback['bmi_analysis'].lower())


class ApiEndpointsTests(TestCase):
    def test_calculate_endpoint_success(self):
        payload = {
            'weight_kg': 75.0,
            'height_m': 1.8,
            'age_years': 28,
            'gender_num': 'male',
            'activity_level': 'moderate',
            'goal': 'muscle gain',
            'target_body_type': 'athletic'
        }
        response = self.client.post(reverse('api_calculate'), payload, content_type='application/json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
        data = response.json()
        self.assertIn('bmi', data)
        self.assertIn('body_fat_pct', data)
        self.assertIn('daily_caloric_target_kcal', data)
        self.assertIn('macro_split', data)
        self.assertIn('meal_guide', data)
        self.assertIn('workout_routine', data)
        self.assertEqual(data['macro_split']['protein_pct'], 40)  # Muscle gain is high protein

    def test_calculate_endpoint_missing_parameters(self):
        # Missing weight_kg
        payload = {
            'height_m': 1.8,
            'age_years': 28,
            'gender_num': 'male',
            'activity_level': 'moderate',
            'goal': 'muscle gain',
            'target_body_type': 'athletic'
        }
        response = self.client.post(reverse('api_calculate'), payload, content_type='application/json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('error', response.json())

    def test_calculate_endpoint_invalid_values(self):
        # Negative weight
        payload = {
            'weight_kg': -75.0,
            'height_m': 1.8,
            'age_years': 28,
            'gender_num': 'male',
            'activity_level': 'moderate',
            'goal': 'muscle gain',
            'target_body_type': 'athletic'
        }
        response = self.client.post(reverse('api_calculate'), payload, content_type='application/json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_profile_detail_and_list_endpoints(self):
        # Ensure clean slate for test profiles
        db_manager.delete_data('profiles', 'test_user_123')
        
        # Test 404 for non-existent profile
        response = self.client.get(reverse('api_profile_detail', kwargs={'user_id': 'test_user_123'}))
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        
        # Save a profile
        payload = {
            'weight_kg': 80.0,
            'height_m': 1.85,
            'age_years': 32,
            'gender_num': 'male',
            'activity_level': 'active',
            'goal': 'weight loss',
            'target_body_type': 'lean'
        }
        response = self.client.post(
            reverse('api_profile_detail', kwargs={'user_id': 'test_user_123'}),
            payload,
            content_type='application/json'
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
        # Get saved profile details
        response = self.client.get(reverse('api_profile_detail', kwargs={'user_id': 'test_user_123'}))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertEqual(data['_id'], 'test_user_123')
        self.assertEqual(data['weight_kg'], 80.0)
        self.assertEqual(data['macro_split']['protein_pct'], 40) # Weight loss low-carb is 40% protein
        
        # Check profiles list
        response = self.client.get(reverse('api_profile_list'))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        profiles = response.json()['profiles']
        self.assertTrue(len(profiles) >= 1)
        self.assertTrue(any(p['_id'] == 'test_user_123' for p in profiles))
        
        # Clean up
        db_manager.delete_data('profiles', 'test_user_123')
