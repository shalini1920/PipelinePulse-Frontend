
🚀 PipelinePulse – CI/CD Pipeline Monitoring & Deployment Tracker

PipelinePulse is a web-based dashboard designed to monitor CI/CD pipeline activities, track Jenkins build results, view deployment history, and monitor Docker containers.

The project brings important DevOps information together in one place through a simple and interactive interface.

🌐 Live Demo

Frontend: https://pipelinepulse-frontend.onrender.com

Backend: https://pipelinepulse-backend.onrender.com

✨ Features

- Dashboard: Overview of pipeline activities and build statistics.
- Jenkins Integration: Track successful and failed pipeline executions.
- Build History: View build numbers, statuses, execution times, and pipeline details.
- Deployment Tracking: View recorded deployment history.
- Docker Monitoring: View running and stopped Docker containers.
- API Integration: Communicate with the Spring Boot backend through REST APIs.
- Responsive UI: Clean dashboard interface for easier navigation.

🛠️ Tech Stack

Category| Technologies
Frontend| React, JavaScript
Styling| Tailwind CSS
Icons| Lucide React
API Integration| Axios, REST APIs
Backend| Java, Spring Boot
Database| MySQL, TiDB
CI/CD| Jenkins, Maven
Containerization| Docker
Version Control| Git, GitHub
Deployment| Render

📸 Project Overview

PipelinePulse provides a centralized interface with the following sections:

- Dashboard
- Builds
- Deployments
- Docker Containers
- Settings

⚙️ Run Locally

Prerequisites

Make sure you have installed:

- Node.js and npm
- Git
- VS Code or any code editor
- PipelinePulse backend

1. Clone the repository

git clone https://github.com/shalini1920/PipelinePulse-Frontend.git

2. Navigate to the project folder

cd PipelinePulse-Frontend

3. Install dependencies

npm install

4. Configure environment variables

Create a ".env" file in the project root:

VITE_API_URL=http://localhost:8081

Make sure the Spring Boot backend is running locally on port 8081.

5. Start the development server

npm run dev

Open the local URL displayed in your terminal, usually:

http://localhost:5173

🔗 Backend Repository

The frontend communicates with the Spring Boot backend using REST APIs.

Backend URL: https://pipelinepulse-backend.onrender.com

🐳 Docker Monitoring Note

Docker monitoring retrieves container information from the Docker environment accessible to the backend.

Local Docker monitoring is supported when the backend runs on the same machine as Docker Desktop.

The deployed Render backend does not have access to the Docker containers running on a personal computer, so Docker monitoring is currently limited to the local environment.

🎯 Project Objective

The main objective of PipelinePulse is to understand how frontend applications can integrate with backend services and DevOps tools to provide visibility into CI/CD activities, build status, deployment records, and container information.

👩‍💻 Developer

Shalini J

- GitHub: https://github.com/Shalini1920
- LinkedIn: https://linkedin.com/in/shalinii19

---

Built as a hands-on learning project to explore Software Development, CI/CD automation, and DevOps integration.