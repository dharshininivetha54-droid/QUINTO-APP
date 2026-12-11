🌸 Quinto: A Peaceful Digital Sanctuary

A calming wellness web app for relaxation, breathing exercises, ambient sounds and private journaling.

Quinto is a relaxation tool, not a medical service.

Features
Google Sign-In, with each user seeing only their own entries
Mood check-in and mood history
Guided breathing (4-7-8, Box, Equal rhythm)
Private journal
Relaxing soundscapes
India crisis support numbers
App Map
Tech Stack
Frontend: HTML, CSS, JavaScript
Backend: Node.js, Express
Auth: Google Identity Services, signed cookie session
Storage: JSON file
Run Locally
Install the packages:
npm install
Create a .env file:
GOOGLE_CLIENT_ID=your-google-client-id
SESSION_SECRET=any-long-random-text
In Google Cloud Credentials, add http://localhost and http://localhost:5000 to Authorized JavaScript origins.
Start the server:
node server.js
Open http://localhost:5000
Project Structure
public/        Frontend (HTML, CSS, JS, images)
server.js      Express server and API
database.js    JSON file storage
Known Limitation

Data is saved in a local JSON file. On hosts with temporary storage (such as Render's free plan), entries are lost on restart or redeploy. A hosted database is needed for real use.

Author

Dharshini, B.Tech CSE, RGCET Pondicherry
