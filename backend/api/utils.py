def calculate_bmi(weight_kg, height_m):
    """
    Calculate BMI: weight (kg) / height (m)^2
    """
    if height_m <= 0:
        return 0.0
    # If height was passed in cm, convert to meters
    if height_m > 3:
        height_m = height_m / 100.0
    return round(weight_kg / (height_m ** 2), 2)


def calculate_body_fat(bmi, age_years, gender_num):
    """
    Calculate Body Fat %: Deurenberg equation
    (1.20 * BMI) + (0.23 * age) - (16.2 * gender) - 5.4
    (gender=1 for male, 0 for female)
    """
    g = 1 if gender_num == 1 or str(gender_num).lower() in ['1', 'male', 'm'] else 0
    bf = (1.20 * bmi) + (0.23 * age_years) - (10.8 * g) - 5.4
    # Body fat cannot be negative
    return round(max(bf, 2.0), 2)


def calculate_bmr(weight_kg, height_m, age_years, gender_num):
    """
    Calculate BMR using the Harris-Benedict formula.
    Male: 88.362 + (13.397 * weight_kg) + (4.799 * height_cm) - (5.677 * age_years)
    Female: 447.593 + (9.247 * weight_kg) + (3.098 * height_cm) - (4.330 * age_years)
    """
    height_cm = height_m * 100.0 if height_m <= 3.0 else height_m
    g = 1 if gender_num == 1 or str(gender_num).lower() in ['1', 'male', 'm'] else 0
    
    if g == 1:
        bmr = 88.362 + (13.397 * weight_kg) + (4.799 * height_cm) - (5.677 * age_years)
    else:
        bmr = 447.593 + (9.247 * weight_kg) + (3.098 * height_cm) - (4.330 * age_years)
        
    return round(max(bmr, 500.0), 2)


def calculate_tdee(bmr, activity_level):
    """
    Calculate TDEE: BMR * activity multiplier
    Sedentary: 1.2, Lightly: 1.375, Moderate: 1.55, Active: 1.725, Extra: 1.9
    """
    act = str(activity_level).strip().lower()
    
    if 'extra' in act or 'extreme' in act or 'intense' in act:
        multiplier = 1.9
    elif 'very' in act:
        multiplier = 1.725
    elif 'moderate' in act or 'medium' in act:
        multiplier = 1.55
    elif 'light' in act or 'low' in act:
        multiplier = 1.375
    elif 'active' in act or 'high' in act:
        multiplier = 1.725
    else:  # Default to sedentary
        multiplier = 1.2
        
    return round(bmr * multiplier, 2)


def calculate_caloric_target(tdee, goal):
    """
    Daily Caloric Target: TDEE - 500 (weight loss), TDEE + 300 (muscle gain), TDEE (maintenance).
    """
    g = str(goal).strip().lower()
    
    if 'loss' in g or 'lose' in g or 'cut' in g:
        target = tdee - 500
    elif 'gain' in g or 'muscle' in g or 'bulk' in g:
        target = tdee + 300
    else:  # Default to maintenance
        target = tdee
        
    # Prevent caloric target from dropping too low for health reasons
    return round(max(target, 1000.0), 2)


def calculate_macros(caloric_target, goal):
    """
    Macronutrient Split: 
    - High protein for muscle gain (40% P, 30% C, 30% F)
    - Balanced for maintenance/fit (30% P, 40% C, 30% F)
    - Low carb for weight loss (40% P, 20% C, 40% F)
    """
    g = str(goal).strip().lower()
    
    if 'gain' in g or 'muscle' in g or 'bulk' in g:
        p_pct, c_pct, f_pct = 0.40, 0.30, 0.30
        split_name = "High Protein (Muscle Gain Focus)"
    elif 'loss' in g or 'lose' in g or 'cut' in g:
        p_pct, c_pct, f_pct = 0.40, 0.20, 0.40
        split_name = "Low Carb (Weight Loss & Fat Burning)"
    else:
        p_pct, c_pct, f_pct = 0.30, 0.40, 0.30
        split_name = "Balanced (Maintenance & Conditioning)"
        
    p_g = (caloric_target * p_pct) / 4.0
    c_g = (caloric_target * c_pct) / 4.0
    f_g = (caloric_target * f_pct) / 9.0
    
    return {
        'split_name': split_name,
        'protein_pct': int(p_pct * 100),
        'carb_pct': int(c_pct * 100),
        'fat_pct': int(f_pct * 100),
        'protein_grams': round(p_g, 1),
        'carb_grams': round(c_g, 1),
        'fat_grams': round(f_g, 1)
    }


def get_body_condition_feedback(bmi, body_fat, gender_num):
    """
    Provide encouraging, science-backed feedback on body condition.
    Never use negative words like "obese" or "bad condition".
    """
    g = 1 if gender_num == 1 or str(gender_num).lower() in ['1', 'male', 'm'] else 0
    
    # BMI positive framing
    if bmi < 18.5:
        bmi_feedback = (
            "Your BMI profile represents an excellent opportunity for muscle building "
            "and strength development. Focusing on progressive resistance training and "
            "a nutrient-dense diet will support your body in building a robust physical baseline."
        )
    elif bmi < 25.0:
        bmi_feedback = (
            "You possess a strong foundation and a highly balanced baseline. This is an "
            "optimal baseline for performance enhancements, muscle conditioning, and fine-tuning "
            "your athletic capabilities."
        )
    elif bmi < 30.0:
        bmi_feedback = (
            "Your body is primed for fat loss and metabolic optimization. This range is "
            "highly responsive to body recomposition, allowing you to build muscle and optimize "
            "energy efficiency simultaneously."
        )
    else:
        bmi_feedback = (
            "Your body is currently primed for metabolic optimization and major strength gains. "
            "Initiating structured activity is an excellent opportunity for muscle building, "
            "improving insulin sensitivity, and developing lasting metabolic health."
        )

    # Body Fat positive framing
    if g == 1:  # Male
        if body_fat < 6.0:
            bf_feedback = "You have an extremely lean profile, optimized for specific, peak athletic conditioning goals."
        elif body_fat < 14.0:
            bf_feedback = "Your body composition is outstanding, displaying excellent conditioning and athletic definition."
        elif body_fat < 18.0:
            bf_feedback = "You maintain a healthy and active body composition, with an excellent balance of energy reserves and muscularity."
        elif body_fat < 25.0:
            bf_feedback = "You have a balanced and stable body composition, serving as a solid base for conditioning and strength."
        else:
            bf_feedback = "Your body composition is primed for body recomposition and strength development, offering a great starting point for metabolic conditioning."
    else:  # Female
        if body_fat < 14.0:
            bf_feedback = "You have an extremely lean profile, optimized for specific, peak athletic conditioning goals."
        elif body_fat < 21.0:
            bf_feedback = "Your body composition is outstanding, displaying excellent conditioning and athletic definition."
        elif body_fat < 25.0:
            bf_feedback = "You maintain a healthy and active body composition, with an excellent balance of energy reserves and muscularity."
        elif body_fat < 32.0:
            bf_feedback = "You have a balanced and stable body composition, serving as a solid base for conditioning and strength."
        else:
            bf_feedback = "Your body composition is primed for body recomposition and strength development, offering a great starting point for metabolic conditioning."
            
    return {
        'bmi_analysis': bmi_feedback,
        'body_fat_analysis': bf_feedback,
        'overall_encouragement': "Remember that body composition is a dynamic marker. Focus on functional progress, strength, and overall vitality as you work toward your goals."
    }


def generate_meal_guide(caloric_target, macro_split):
    """
    Generate a dynamic daily meal guide based on caloric target and macro split.
    """
    split_name = macro_split['split_name']
    
    # Calculate calorie and macro divisions
    # Breakfast: 25%, Lunch: 35%, Snack: 15%, Dinner: 25%
    meal_pcts = {
        'Breakfast': 0.25,
        'Lunch': 0.35,
        'Snack': 0.15,
        'Dinner': 0.25
    }
    
    # Meal templates based on goal/split
    if "High Protein" in split_name:
        meal_templates = {
            'Breakfast': "Protein oatmeal made with 1 scoop whey protein, egg whites scrambled with spinach, and a handful of mixed berries.",
            'Lunch': "Grilled chicken breast, quinoa, steamed broccoli with a drizzle of olive oil, and a squeeze of lemon juice.",
            'Snack': "Low-fat Greek yogurt, a small handful of raw almonds, and chia seeds.",
            'Dinner': "Baked salmon filet, roasted sweet potato wedges, and roasted asparagus spears."
        }
    elif "Low Carb" in split_name:
        meal_templates = {
            'Breakfast': "Scrambled whole eggs with spinach, mushrooms, and half an avocado sliced on the side.",
            'Lunch': "Grilled turkey breast strips wrapped in large romaine lettuce leaves, topped with tomatoes and olive oil dressing, served with a handful of walnuts.",
            'Snack': "Whey protein shake with unsweetened almond milk and 1 tablespoon of sugar-free peanut butter.",
            'Dinner': "Grilled ribeye steak (or extra firm tofu), roasted cauliflower mash with garlic, and sautéed green beans."
        }
    else:  # Balanced
        meal_templates = {
            'Breakfast': "Two scrambled eggs on whole-wheat toast, accompanied by a medium banana.",
            'Lunch': "Brown rice or quinoa bowl with mixed roasted vegetables, black beans, and grilled lean chicken or baked tofu.",
            'Snack': "Apple slices paired with 1.5 tablespoons of almond or peanut butter.",
            'Dinner': "Baked cod or chicken breast, wild rice, and a large side salad of mixed greens with olive oil vinaigrette."
        }
        
    meals = []
    for name, pct in meal_pcts.items():
        meal_cal = round(caloric_target * pct)
        meal_p = round(macro_split['protein_grams'] * pct, 1)
        meal_c = round(macro_split['carb_grams'] * pct, 1)
        meal_f = round(macro_split['fat_grams'] * pct, 1)
        
        meals.append({
            'meal_name': name,
            'description': meal_templates[name],
            'calories': meal_cal,
            'protein_g': meal_p,
            'carbs_g': meal_c,
            'fat_g': meal_f
        })
        
    return meals


def generate_workout_routine(target_body_type):
    """
    Generate a weekly workout routine customized by target body type (Lean, Athletic, Muscular, Toned).
    """
    body_type = str(target_body_type).strip().lower()
    
    # Core exercise library
    pushups = {
        'name': "Push-ups",
        'target': "Chest, Shoulders, Triceps & Core",
        'sets_reps': "3 sets x 12-15 reps",
        'steps': ["Place hands shoulder-width apart, feet together.", "Engage core and keep body in a straight line.", "Lower chest to the floor with control.", "Press back up explosively to starting position."],
        'video_id': "IODxDxX7oi4"
    }
    squats = {
        'name': "Squats",
        'target': "Quads, Glutes, Hamstrings & Lower Back",
        'sets_reps': "3 sets x 15 reps",
        'steps': ["Stand with feet shoulder-width apart, chest upright.", "Hinge hips back and bend knees to lower down.", "Keep knees tracking over toes, descend to parallel.", "Drive through heels to return to standing."],
        'video_id': "U3HlEF_E9fo"
    }
    plank = {
        'name': "Plank Hold",
        'target': "Abdominals, Lower Back & Core Stability",
        'sets_reps': "3 rounds x 45-60 seconds",
        'steps': ["Support weight on forearms and toes.", "Align elbows directly under shoulders.", "Maintain a rigid, straight line from head to heels.", "Squeeze core and glutes, breathing steadily."],
        'video_id': "pSHjTRCQxIw"
    }
    bridges = {
        'name': "Glute Bridges",
        'target': "Glutes, Hamstrings & Posterior Chain",
        'sets_reps': "3 sets x 20 reps",
        'steps': ["Lie on back, knees bent, feet flat on the floor.", "Drive through heels to lift hips toward the ceiling.", "Squeeze glutes at the top, forming a straight line.", "Lower hips slowly back to the ground."],
        'video_id': "wPM8co452C0"
    }
    cardio = {
        'name': "Jumping Jacks",
        'target': "Cardiovascular System & General Conditioning",
        'sets_reps': "5 rounds x 1 minute",
        'steps': ["Stand tall with feet together, arms at sides.", "Jump while extending feet wide and raising arms overhead.", "Return to starting position immediately and repeat."],
        'video_id': "iSSAk4Xg5y0"
    }
    db_rows = {
        'name': "Dumbbell Rows",
        'target': "Lats, Upper Back & Biceps",
        'sets_reps': "3 sets x 12 reps",
        'steps': ["Hinge forward at 45 degrees, back completely flat.", "Pull weights toward your ribcage, elbows tucked.", "Squeeze shoulder blades together at the top.", "Lower weights slowly to starting position."],
        'video_id': "I-qgR0_38s0"
    }
    overhead_press = {
        'name': "Overhead Press",
        'target': "Deltoids, Upper Chest & Triceps",
        'sets_reps': "3 sets x 12 reps",
        'steps': ["Stand tall with dumbbells at shoulder height.", "Press weights straight up until arms are fully locked.", "Slowly lower dumbbells back to shoulders."],
        'video_id': "2yjwXTZQDDI"
    }
    deadlifts = {
        'name': "Romanian Deadlifts",
        'target': "Hamstrings, Glutes & Spinal Erectors",
        'sets_reps': "3 sets x 12 reps",
        'steps': ["Hold weights in front of thighs, stand tall.", "Hinge hips backward, sliding weights down shins.", "Keep back flat and knees slightly bent.", "Drive hips forward and squeeze glutes to stand."],
        'video_id': "hCDzSR6bW10"
    }
    lunges = {
        'name': "Walking Lunges",
        'target': "Quads, Glutes & Balance",
        'sets_reps': "3 sets x 15 steps per leg",
        'steps': ["Take a large step forward with one leg.", "Lower hips until back knee is near the floor.", "Keep front knee aligned over ankle.", "Step forward with back leg to repeat."],
        'video_id': "QOVaHwm-QEc"
    }
    bench_press = {
        'name': "Flat Bench Press",
        'target': "Pectorals, Anterior Deltoids & Triceps",
        'sets_reps': "4 sets x 8 reps",
        'steps': ["Lie flat on a bench, feet planted on the floor.", "Lower barbell or dumbbells slowly to chest level.", "Press weights up explosively, locking out arms.", "Control the descent back to chest."],
        'video_id': "gRVjAtPip0Y"
    }
    pullups = {
        'name': "Pull-ups / Lat Pulldown",
        'target': "Lats, Biceps & Grip Strength",
        'sets_reps': "3 sets x 8-10 reps",
        'steps': ["Hang from pull-up bar with overhand grip.", "Pull chest up to bar, elbows driving down.", "Lower down slowly to full hang."],
        'video_id': "eGo4IYlasUM"
    }

    routines = {
        'lean': {
            'focus': "High-intensity interval training (HIIT), moderate strength training, and cardiovascular endurance to build a lean and defined physique.",
            'schedule': [
                {'day': "Monday", 'workout': "Upper Body + Core (Hypertrophy & Conditioning focus)", 'details': "Push-ups, dumbbell rows, overhead press, and plank holds.", 'exercises': [pushups, db_rows, overhead_press, plank]},
                {'day': "Tuesday", 'workout': "Cardio (HIIT / LISS interval workout)", 'details': "Jumping jacks and sprint intervals.", 'exercises': [cardio, {'name': "Sprint Intervals", 'target': "Aerobic Capacity", 'sets_reps': "10 rounds x 30s sprint / 30s walk", 'steps': ["Sprint at 90% max effort for 30 seconds.", "Walk or light jog for 30 seconds to recover.", "Repeat for 10 total rounds."], 'video_id': "iSSAk4Xg5y0"}]},
                {'day': "Wednesday", 'workout': "Lower Body (Strength & Definition focus)", 'details': "Goblet squats, Romanian deadlifts, and walking lunges.", 'exercises': [squats, deadlifts, lunges]},
                {'day': "Thursday", 'workout': "Rest / Active Recovery", 'details': "Rest day or light active recovery. 30-minute walk, stretching, or dynamic mobility routine.", 'exercises': []},
                {'day': "Friday", 'workout': "Full Body Conditioning Circuit", 'details': "Bridges, squats, pushups, and jumping jacks.", 'exercises': [bridges, squats, pushups, cardio]},
                {'day': "Saturday", 'workout': "Steady State Cardio + Core Stability", 'details': "Steady state jog and plank hold variations.", 'exercises': [{'name': "Incline Walking / Jogging", 'target': "Cardiovascular System", 'sets_reps': "30 minutes LISS", 'steps': ["Maintain brisk pace on treadmill or outdoor trail.", "Keep heart rate in zone 2 (approx 120-140 bpm).", "Focus on upright posture and breathing."], 'video_id': "iSSAk4Xg5y0"}, plank]},
                {'day': "Sunday", 'workout': "Rest", 'details': "Complete rest. Prioritize sleep, hydration, and nutritional recovery.", 'exercises': []}
            ]
        },
        'athletic': {
            'focus': "Functional movements, agility, explosive power, and metabolic conditioning to optimize athletic performance.",
            'schedule': [
                {'day': "Monday", 'workout': "Power & Agility (Plyometrics & Speed work)", 'details': "Explosive squats and jumping jacks.", 'exercises': [squats, cardio]},
                {'day': "Tuesday", 'workout': "Full Body Strength & Power", 'details': "Barbell squats, overhead press, pull-ups, and planks.", 'exercises': [squats, overhead_press, pullups, plank]},
                {'day': "Wednesday", 'workout': "Functional Conditioning (AMRAP / EMOM)", 'details': "Pull-ups, push-ups, squats, and plank holds.", 'exercises': [pullups, pushups, squats, plank]},
                {'day': "Thursday", 'workout': "Rest / Active Recovery", 'details': "Light mobility work, foam rolling, and walking to promote blood flow and tissue healing.", 'exercises': []},
                {'day': "Friday", 'workout': "Athletic Conditioning Circuit", 'details': "Push-ups, squats, glute bridges, and cardio.", 'exercises': [pushups, squats, bridges, cardio]},
                {'day': "Saturday", 'workout': "Endurance Run & Mobility", 'details': "Steady jogging and lower body stretching.", 'exercises': [{'name': "Tempo Run", 'target': "Cardiovascular Threshold", 'sets_reps': "20-30 minutes tempo run", 'steps': ["Warm up with 5 minutes of brisk walking.", "Run at a challenging but sustainable pace.", "Cool down with 5 minutes of walking."], 'video_id': "iSSAk4Xg5y0"}]},
                {'day': "Sunday", 'workout': "Rest", 'details': "Complete rest. Prioritize muscle recovery, sleep, and hydration.", 'exercises': []}
            ]
        },
        'muscular': {
            'focus': "Progressive overload, resistance training (hypertrophy), and compound lifts to maximize muscle size and strength.",
            'schedule': [
                {'day': "Monday", 'workout': "Push Day (Chest, Shoulders, Triceps)", 'details': "Flat bench press, overhead press, push-ups, and front raises.", 'exercises': [bench_press, overhead_press, pushups]},
                {'day': "Tuesday", 'workout': "Pull Day (Back, Biceps)", 'details': "Dumbbell rows, pull-ups, and bicep curls.", 'exercises': [db_rows, pullups]},
                {'day': "Wednesday", 'workout': "Legs & Core (Lower Body Strength)", 'details': "Squats, Romanian deadlifts, walking lunges, and plank holds.", 'exercises': [squats, deadlifts, lunges, plank]},
                {'day': "Thursday", 'workout': "Rest / Active Recovery", 'details': "Rest day. Short light walk and foam rolling. Limit caloric expenditure to optimize growth.", 'exercises': []},
                {'day': "Friday", 'workout': "Upper Body Hypertrophy", 'details': "Flat bench press, dumbbell rows, overhead press, and pull-ups.", 'exercises': [bench_press, db_rows, overhead_press, pullups]},
                {'day': "Saturday", 'workout': "Lower Body Hypertrophy & Core", 'details': "Squats, lunges, glute bridges, and plank holds.", 'exercises': [squats, lunges, bridges, plank]},
                {'day': "Sunday", 'workout': "Rest", 'details': "Complete rest. Focus on high protein intake and structural recovery.", 'exercises': []}
            ]
        },
        'toned': {
            'focus': "High-repetition resistance training, core stability, and light-to-moderate cardio for endurance and muscular definition.",
            'schedule': [
                {'day': "Monday", 'workout': "Full Body Resistance (High-rep, Low-weight)", 'details': "Squats, overhead press, push-ups, and glute bridges.", 'exercises': [squats, overhead_press, pushups, bridges]},
                {'day': "Tuesday", 'workout': "Core & Pilates/Yoga Stability", 'details': "Plank holds and stretching exercises.", 'exercises': [plank]},
                {'day': "Wednesday", 'workout': "Upper Body Definition & LISS Cardio", 'details': "Dumbbell rows, push-ups, and cardio.", 'exercises': [db_rows, pushups, cardio]},
                {'day': "Thursday", 'workout': "Rest / Active Recovery", 'details': "Rest day. Gentle stretching and 30-minute light stroll outside.", 'exercises': []},
                {'day': "Friday", 'workout': "Lower Body Toning (Glute & Quad focus)", 'details': "Glute bridges, squats, and walking lunges.", 'exercises': [bridges, squats, lunges]},
                {'day': "Saturday", 'workout': "Cardio & Core Stability", 'details': "Jumping jacks and plank holds.", 'exercises': [cardio, plank]},
                {'day': "Sunday", 'workout': "Rest", 'details': "Complete rest. Hydrate well, stretch, and prepare for the upcoming week.", 'exercises': []}
            ]
        }
    }
    
    # Default to toned if not matched
    return routines.get(body_type, routines['toned'])


def perform_fitness_calculations(weight_kg, height_m, age_years, gender_num, activity_level, goal, target_body_type):
    """
    Run all fitness calculations and return the complete payload.
    """
    bmi = calculate_bmi(weight_kg, height_m)
    body_fat = calculate_body_fat(bmi, age_years, gender_num)
    bmr = calculate_bmr(weight_kg, height_m, age_years, gender_num)
    tdee = calculate_tdee(bmr, activity_level)
    caloric_target = calculate_caloric_target(tdee, goal)
    macro_split = calculate_macros(caloric_target, goal)
    feedback = get_body_condition_feedback(bmi, body_fat, gender_num)
    meal_guide = generate_meal_guide(caloric_target, macro_split)
    workout_routine = generate_workout_routine(target_body_type)
    
    return {
        'weight_kg': weight_kg,
        'height_m': height_m,
        'age_years': age_years,
        'gender_num': gender_num,
        'activity_level': activity_level,
        'goal': goal,
        'target_body_type': target_body_type,
        'bmi': bmi,
        'body_fat_pct': body_fat,
        'bmr_kcal': bmr,
        'tdee_kcal': tdee,
        'daily_caloric_target_kcal': caloric_target,
        'macro_split': macro_split,
        'feedback': feedback,
        'meal_guide': meal_guide,
        'workout_routine': workout_routine
    }
