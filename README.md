# Healthcare Analytics Dashboard

Hi and welcome to my repository for the **Healthcare Analytics Dashboard**. 

I built this full-stack web application as part of my 1st Semester MSc Project at UPEC. My main goal was to create a tool that makes it easier to visualize and analyze medical data—specifically biomedical time-series (like ECG and EEG signals) and clinical images.

## What it does

I wanted to provide an intuitive, real-time dashboard to handle complex healthcare data. Here’s what I implemented:

- **Signal Analysis**: You can process and visualize signals like ECG and EEG in real-time.
- **Spectrum Processing**: I added advanced spectral analysis for medical time-series data.
- **Medical Imaging**: There are tools for analyzing and processing clinical images directly in the app.
- **Interactive Visualizations**: I built the dynamic UI with React and used Chart.js for all the interactive graphs.
- **Secure Data Storage**: Patient and health data are stored securely using a MySQL backend I connected via SQLAlchemy.

## How I built it (Tech Stack)

I split the project into a React frontend and a Python Flask backend.

### Frontend
- **React (v18)** - My core UI framework
- **Vite** - For a fast development setup
- **Chart.js & react-chartjs-2** - For the data visualizations
- **Framer Motion** - To make the UI feel smooth with animations
- **Lucide React** - For the icons
- **Axios** - To handle my REST API calls

### Backend
- **Python Flask** - My REST API framework
- **SQLAlchemy & PyMySQL** - For my MySQL database integration
- **Pandas & NumPy** - For all the heavy data lifting and math
- **SciPy** - To handle the core signal and spectrum processing
- **OpenCV & Pillow** - For processing the medical images

## Project Structure

Here's a quick look at how I organized my code:

```text
├── backend/
│   ├── app.py              # My main Flask app
│   ├── routes/             # Where I split up the API endpoints (analysis, data, image, etc.)
│   ├── requirements.txt    # Python packages needed
│   └── uploads/            # Temporary storage for processing files
├── frontend/
│   ├── src/
│   │   ├── components/     # All my React components
│   │   ├── App.jsx         # Main React entry point
│   │   └── api.js          # API service file
│   ├── package.json        
│   └── vite.config.js      
└── README.md
```

## How to run it locally

If you want to try it out on your own machine, here is how you can set it up:

### Prerequisites
Make sure you have Node.js (v18+), Python (v3.8+), and a MySQL Server installed.

### 1. Set up the Database
Create a MySQL database and update my backend `.env` file with your connection stuff:
```env
DB_USER=root
DB_PASS=your_password
DB_HOST=localhost
DB_NAME=healthcare_db
```

### 2. Start the Backend
Open a terminal, go to the `backend` folder, and set up the Python environment:
```bash
cd backend
python -m venv venv
# On Windows:
venv\Scripts\activate
# On Mac/Linux:
# source venv/bin/activate

pip install -r requirements.txt
python app.py
```
This will start my Flask API on `http://localhost:5000`.

### 3. Start the Frontend
Open another terminal, go to the `frontend` folder, install the packages, and run it:
```bash
cd frontend
npm install
npm run dev
```
You can now open the React app in your browser at `http://localhost:5173`.

---

Thanks for checking out my project! Let me know if you have any questions or feedback.
