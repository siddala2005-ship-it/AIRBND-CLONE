# 🏡 Airbnb Clone

A full-stack Airbnb-inspired web application that allows users to explore property listings and view accommodation details.

This project is currently **under development** and is being built to strengthen my **full-stack development skills using Node.js and MongoDB**.

---

## 🚧 Project Status

⚠️ Work in Progress  

The project is actively being developed and new features are continuously being added.

The app is prepared for deployment as a Node.js web service on Render.

---

## ✨ Current Features

- Property listings display
- Dynamic pages using EJS templates
- Server-side rendering
- Backend API using Node.js and Express
- MongoDB database integration
- Organized MVC project structure

---

## 🛠️ Tech Stack

### Frontend
- HTML
- CSS
- JavaScript

### Backend
- Node.js
- Express.js
- EJS (Embedded JavaScript Templates)

### Database
- MongoDB

### Deployment
- Render

### Tools
- Git
- GitHub
- VS Code

---

## 📂 Project Structure

```
airbnb-clone/
│
├── models/
│
├── controllers/
├── routes/
│
├── views/
│   ├── layouts
│   ├── listings
│   └── partials
│
├── public/
│   ├── css
│   ├── js
│   └── images
│
├── app.js
└── package.json
```

Route files define URL patterns and attach middleware; controller files contain request-handling logic for listings, reviews, and users.

---

## ⚙️ Installation

### 1. Clone the repository

```
git clone https://github.com/yourusername/airbnb-clone.git
```

### 2. Navigate to the project folder

```
cd airbnb-clone
```

### 3. Install dependencies

```
npm install
```

### 4. Run the server

```
npm start
```

Open in browser:

```
http://localhost:5050
```

### Add starter listings

Set `MONGO_URI` in `.env` to the database you want to seed. For Atlas, include `/wonderlust` after the cluster host. Then run:

```
npm run seed
```

The seed command inserts the sample listings only when the target database has no listings; it does not delete or overwrite existing listings.

## Deploying on Render

1. Push the project to a GitHub repository and create a **Web Service** in Render.
2. Set the **Root Directory** to `majorproject` if the repository contains this project inside that folder. Leave it blank if `majorproject` itself is the repository root.
3. Use **Build Command** `npm ci` and **Start Command** `npm start`. The project requires Node.js 22.
4. Add these environment variables in Render:
   - `NODE_ENV` = `production`
   - `MONGO_URI` = your MongoDB Atlas connection string
   - `SESSION_SECRET` = a new, long random secret (generate one with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)
   - `APP_BASE_URL` = the deployed HTTPS URL of the Render service, for password-reset links
5. Set the Render **Health Check Path** to `/healthz`.
6. Deploy, then confirm the service is healthy and the logs show `database connected`.

Configure MongoDB Atlas network access to allow connections from your Render service. Use Render's outbound IP addresses when available; otherwise, Atlas may require allowing connections from any IP, so use a strong database password and restrict database permissions.

Cloudinary variables (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`) are optional, but image uploads won't work without them. `MAP_TOKEN` enables map/geocoding features. SMTP variables (`SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, and optionally `EMAIL_FROM`) are required for password-reset emails. Add secrets only in Render's environment settings, not to Git.

---

## 📚 Learning Goals

This project helped me learn:

- Full Stack Web Development
- RESTful routing
- MongoDB database integration
- Server-side rendering with EJS
- MVC architecture in Node.js

---

## 🔮 Future Improvements

- User authentication (Login / Signup)
- Add new property listings
- Edit and delete listings
- Image upload support
- Reviews and ratings
- Booking functionality
- Deployment on Vercel

---

## 👨‍💻 Author

**Siddala Sai Kumar**

B.Tech – Electronics and Communication Engineering  
BV Raju Institute of Technology

## Form Validation

Forms use Bootstrap validation styling. The `novalidate` attribute disables inconsistent browser messages, while `public/js/script.js` checks each `.needs-validation` form with `checkValidity()` and displays the standard Bootstrap feedback.

## Password Reset Email

The forgot-password flow sends a one-time reset link by email. Configure these environment variables before using it:

- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, and `SMTP_PASS`
- `SMTP_SECURE=true` when the SMTP provider requires TLS on connect (commonly port 465); otherwise use `false` (commonly port 587)
- `EMAIL_FROM` (optional; defaults to `SMTP_USER`)
- `APP_BASE_URL` (optional; defaults to `http://localhost:5050`, set this to the deployed site URL in production)

Copy `.env.example` to `.env` in the project folder and fill in the values from your email provider. For Gmail, use `smtp.gmail.com`, port `587`, `SMTP_SECURE=false`, your Gmail address as `SMTP_USER`, and a Google App Password (not your regular Gmail password) as `SMTP_PASS`. Gmail App Passwords require 2-Step Verification.

Restart the server after changing `.env`. Reset links expire after 15 minutes and can only be used once. `.env` is ignored by Git; never commit or share its credentials.

## Authorization

Listing pages are public to view. Creating a listing and adding a review require login. Only a listing's owner can edit or delete it; only a review's author or the listing owner can delete that review. Existing reviews without an author can only be deleted by the listing owner. Resource deletion uses POST forms with method override rather than GET requests.

## Listing Image Uploads

Listing owners can upload one JPG, PNG, WEBP, or GIF image up to 5 MB when creating or editing a listing. Multer sends uploaded images to the `wonderlust` folder in Cloudinary, and the listing stores the secure image URL and Cloudinary public ID. An image URL can also be used instead.

Copy `.env.example` to `.env` and set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` from your Cloudinary dashboard. Restart the app after setting them. The `.env` file is ignored by Git; do not commit or share its contents. When an image is replaced or its listing is deleted, the previous Cloudinary image is removed as well.
