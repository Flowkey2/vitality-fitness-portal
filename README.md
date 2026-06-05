# Vitality.ai — Bio-Metric Optimization Portal

Vitality.ai is a premium full-stack health analysis and fitness mapping portal. It features a modern, neon-glassmorphic dark UI, multi-layer animations, custom metabolic formulas, hydration logging, and an interactive workout scheduler complete with video training demonstration classes.

---

## 🌟 Key Features

1. **Identity & Stats (Layer 1)**: Interactive sliders and forms validating name, age, height (cm), weight (kg), and gender.
2. **Ambitions & Habits (Layer 2)**: Custom selection grids for active routines (sedentary to extra active), fitness goal (loss, maintenance, gain), dietary preference (veg, vegan, non-veg), and target body type (lean, athletic, muscular, toned).
3. **Vitality Dashboard (Layer 3)**:
   - **BMI & Body Fat Meters**: Glowing gauges tracking body composition with strictly encouraging, positive, and science-backed feedback (no negative phrasing).
   - **Caloric Budgets**: Basal Metabolic Rate (BMR) and Total Daily Energy Expenditure (TDEE) comparisons.
   - **Macronutrient split**: Renders target macros (Protein, Carbs, Fats) in progress bars.
   - **Hydration Tracker**: Interactive logging cup tool.
   - **Workout Playlist Guide**: Interactive daily training schedules featuring **🎥 Video Demonstration** tutorials alongside **🎨 Neon Form Illustrations** for each exercise.
4. **Dual-Mode Database**: Employs a database manager that connects to MongoDB when a connection string is provided, and automatically falls back to a local SQLite database out-of-the-box.

---

## 🧮 Calculations & Positive Framing

### Bio-Metric Formulas
- **BMI**: $\text{weight (kg)} / (\text{height (m)})^2$
- **Body Fat %** (Deurenberg Formula): 
  $$\text{Body Fat \%} = (1.20 \times \text{BMI}) + (0.23 \times \text{Age}) - (10.8 \times \text{Gender}) - 5.4$$
  *(Gender is 1 for male, 0 for female)*
- **BMR** (Harris-Benedict Formula):
  - Male: $88.362 + (13.397 \times \text{weight\_kg}) + (4.799 \times \text{height\_cm}) - (5.677 \times \text{age\_years})$
  - Female: $447.593 + (9.247 \times \text{weight\_kg}) + (3.098 \times \text{height\_cm}) - (4.330 \times \text{age\_years})$
- **TDEE**: BMR multiplied by active multipliers (Sedentary: 1.2, Light: 1.375, Moderate: 1.55, Active: 1.725, Extra: 1.9).
- **Caloric Targets**: Weight Loss = TDEE - 500 kcal, Muscle Gain = TDEE + 300 kcal, Maintenance = TDEE.

---

## 📂 Project Structure

```
vitality-fitness-portal/
├── backend/                  # Python Django REST API
│   ├── manage.py
│   ├── fitness_backend/      # Project settings & routing
│   ├── api/                  # REST API views, calculations, & tests
│   ├── db_manager.py         # Dual-mode database manager
│   └── requirements.txt      # Backend Python dependencies
└── frontend/                 # React frontend
    ├── package.json
    ├── tailwind.config.js    # Tailwind configuration
    ├── src/
    │   ├── App.jsx           # Main React component
    │   ├── api.js            # API connection & local calculations fallback
    │   └── assets/           # Neon exercise illustrations
    └── index.html
```

---

## 🚀 Running the Project Locally

### 1. Start the Python Django Backend
Open your terminal inside the `backend` folder and run:
```bash
# Set up virtual environment (if not already done)
py -m venv venv
venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run the local server
python manage.py runserver 0.0.0.0:8000
```

### 2. Start the React Frontend
Open your terminal inside the `frontend` folder and run:
```bash
# Install dependencies
npm install

# Run the development server
npm run dev
```
Open **http://localhost:5173** (or **http://localhost:5174**) in your web browser.

---

## ☁️ Cloud Deployment Guide

### 1. Set Up MongoDB Atlas (Cloud Database)
1. Create a free shared cluster on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Under **Network Access**, add `0.0.0.0/0` to allow access from Render's dynamic IP addresses.
3. Under **Database Access**, create a user credentials.
4. Copy the connection string (e.g. `mongodb+srv://<username>:<password>@cluster0.xxxx.mongodb.net/?retryWrites=true&w=majority`).

### 2. Deploy Backend on Render
1. Create a new **Web Service** on [Render](https://render.com) linked to your repository.
2. Set configuration settings:
   - **Root Directory**: `backend`
   - **Runtime**: `Python`
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `gunicorn fitness_backend.wsgi`
3. Add **Environment Variable**:
   - Key: `MONGO_URI`
   - Value: *(Your MongoDB Atlas connection string)*

### 3. Deploy Frontend on Vercel
1. Create a new project on [Vercel](https://vercel.com) linked to your repository.
2. Set configuration settings:
   - **Root Directory**: `frontend`
3. Add **Environment Variable**:
   - Key: `VITE_API_URL`
   - Value: *(Your Render backend web service URL)*
4. Click **Deploy**.
