const express = require('express');
const path = require('path');
const mongoose = require('mongoose');
const multer = require('multer');
const session = require('express-session');
const passport = require('passport');
const LeaveApplication = require('./models/LeaveApplication');
const LeaveAcademic = require('./models/LeaveAcademic');

const app = express();
const PORT = process.env.PORT || 3000;

// EJS Setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));


// Static files
app.use(express.static(path.join(__dirname, 'public')));

// Body parsers
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// MongoDB connection
mongoose.connect('mongodb+srv://tushar:tushar1258@cluster25.hzbjrg7.mongodb.net/?retryWrites=true&w=majority&appName=Cluster25', {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => console.log("MongoDB connected"))
.catch((err) => console.error("MongoDB connection error:", err));

// Multer setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

// Passport config
require('./config/passport');
app.use(session({
  secret: 'your_session_secret',
  resave: false,
  saveUninitialized: false
}));
app.use(passport.initialize());
app.use(passport.session());

// Auth middleware
function ensureAuthenticated(req, res, next) {
  if (req.isAuthenticated() && req.user?.email === 'ts932004@gmail.com') return next();
  return req.isAuthenticated() ? res.status(403).send('Access denied') : res.redirect('/');
}

function ensureAuthenticated2(req, res, next) {
  if (req.isAuthenticated() && req.user?.email === 'barnwal.tushar2004@gmail.com') return next();
  return req.isAuthenticated() ? res.status(403).send('Access denied') : res.redirect('/');
}

// Routes
app.get("/", (req, res) => res.render("index.ejs"));
app.get("/hostelLeave", (req, res) => res.render("hostel"));
app.get("/academicLeave", (req, res) => res.render("academic"));
app.get("/courseRegistration", (req, res) => res.render("course reg"));


//    // -> student authentication
function isStudentEmail(req, res, next) {
  if (!req.isAuthenticated()) return res.redirect('/');

  const email = req.user?.email;
  const match = email.match(/^(\d{5})@iiitu\.ac\.in$/);

  if (!match) return res.status(403).send('Access denied');

  const rollNo = match[1];

  Promise.all([
    LeaveApplication.find({ rollNo }),
    LeaveAcademic.find({ rollNo })
  ])
    .then(([hostelLeaves, academicLeaves]) => {
      req.studentRoll = rollNo;
      req.hostelLeaves = hostelLeaves;
      req.academicLeaves = academicLeaves;
      next();
    })
    .catch(err => {
      console.error('Error fetching student leaves:', err);
      res.status(500).send('Server error');
    });
}


app.get('/student/dashboard', isStudentEmail, (req, res) => {
  res.render('studentLeaves', {
    rollNo: req.studentRoll,
    hostelLeaves: req.hostelLeaves,
    academicLeaves: req.academicLeaves
  });
});

// Form submission route
app.post('/submit', upload.single('document'), async (req, res) => {
  try {
    const data = req.body;

    const newApp = new LeaveApplication({
      studentName: data.studentName,
      rollNo: data.rollNo,
      roomNo: data.roomNo,
      purpose: data.purpose,
      departureDateTime: data.departureDateTime ? new Date(data.departureDateTime) : null,
      arrivalDateTime: data.arrivalDateTime ? new Date(data.arrivalDateTime) : null,
      noOfDays: data.noOfDays,
      surityName: data.surityName,
      surityContact: data.surityContact,
      studentSignature: data.studentSignature,
      document: req.file?.filename || ""
    });

    await newApp.save();

    res.render('dashboard', {
      title: 'Application Dashboard',
      submissionStatus: newApp.submissionStatus,
      hostelAttendantStatus: newApp.hostelAttendantStatus,
      adminHodStatus: newApp.adminHodStatus
    });
  } catch (err) {
    console.error("Submission error:", err);
    res.status(500).send("Error submitting application");
  }
});

//      // submit academic form leave
app.post('/submit-academic-leave', async (req, res) => {
  try {
    const data = req.body;

    const newLeave = new LeaveAcademic({
      date: data.date ? new Date(data.date) : null,
      studentName: data.studentName,
      branchSemester: data.branchSemester,
      rollNo: data.rollNo,
      daysRequested: data.daysRequested,
      leaveFrom: data.leaveFrom ? new Date(data.leaveFrom) : null,
      leaveTo: data.leaveTo ? new Date(data.leaveTo) : null,
      reason: data.reason,
      signature: data.signature,
      approval: data.approval || null
    });

    await newLeave.save();

    res.render('dashboardAcademic', {
      submissionStatus: newLeave.submissionStatus,
      adminHodStatus: newLeave.adminHodStatus,

      title: 'Academic Leave Submitted',
      leave: newLeave
    });

  } catch (err) {
    console.error("Academic Leave Submission Error:", err);
    res.status(500).send("Error submitting academic leave form");
  }
});




// Dashboard route
app.get('/dashboard/:id', async (req, res) => {
  try {
    const app = await LeaveApplication.findById(req.params.id);
    if (!app) return res.status(404).send('Application not found');

    res.render('dashboard', {
      title: 'Application Dashboard',
      submissionStatus: app.submissionStatus,
      hostelAttendantStatus: app.hostelAttendantStatus,
      adminHodStatus: app.adminHodStatus,
      app
    });
  } catch (err) {
    console.error('Dashboard load error:', err);
    res.status(500).send('Internal Server Error');
  }
});

// Attendant routes
app.get('/attendant/applications', ensureAuthenticated, async (req, res) => {
  try {
    const apps = await LeaveApplication.find().sort({ createdAt: -1 });
    const academicApplications = await LeaveAcademic.find().sort({ createdAt: -1 });
    res.render('attendantApplications', { applications: apps, academicApplications });
  } catch (err) {
    res.status(500).send("Failed to load applications");
  }
});

app.post('/applications/:id/attendantApprove', async (req, res) => {
  try {
    await LeaveApplication.findByIdAndUpdate(req.params.id, {
      hostelAttendantStatus: 'approved'
    });
    res.redirect(`/attendant/applications`);
  } catch (err) {
    console.error('Attendant approval error:', err);
    res.status(500).send("Server error");
  }
});

app.post('/applications/:id/attendantReject', async (req, res) => {
  try {
    await LeaveApplication.findByIdAndUpdate(req.params.id, {
      hostelAttendantStatus: 'rejected'
    });
    res.redirect(`/attendant/applications`);
  } catch (err) {
    console.error('Attendant rejection error:', err);
    res.status(500).send("Server error");
  }
});



// Admin routes
app.get('/admin',ensureAuthenticated2, async(req,res)=>{
  res.render("iAmAdmin");
});
app.get('/admin/applications', async (req, res) => {
  try {
    const apps = await LeaveApplication.find({
      hostelAttendantStatus: 'approved',
      adminHodStatus: { $in: ['pending', 'approved'] }
    }).sort({ createdAt: -1 });

    res.render('adminApplications', { applications: apps });
  } catch (err) {
    res.status(500).send("Failed to load applications");
  }
});

app.get('/admin/applicationsAcademic', async (req, res) => {
  try {
    const apps = await LeaveAcademic.find({}).sort({ createdAt: -1 });

    res.render('adminApplicationsAcademic', { applications: apps });
  } catch (err) {
    res.status(500).send("Failed to load applications");
  }
});

app.post('/academicLeave/:id/approve', async (req, res) => {
  try {
    await LeaveAcademic.findByIdAndUpdate(req.params.id, {
      adminHodStatus: 'approved'
    });
    res.redirect('/admin/applicationsAcademic');
  } catch (err) {
    res.status(500).send("Server error");
  }
});

app.post('/academicLeave/:id/reject', async (req, res) => {
  try {
    await LeaveAcademic.findByIdAndUpdate(req.params.id, {
      adminHodStatus: 'rejected'
    });
    res.redirect('/admin/applicationsAcademic');
  } catch (err) {
    res.status(500).send("Server error");
  }
});
app.get('/dashboardAcademic/:id', async (req, res) => {
  try {
    const app = await LeaveAcademic.findById(req.params.id);
    if (!app) return res.status(404).send('Application not found');

    res.render('dashboardAcademic', {
      title: 'Application Dashboard',
      submissionStatus: app.submissionStatus,
      adminHodStatus: app.adminHodStatus,
      app
    });
  } catch (err) {
    console.error('Dashboard load error:', err);
    res.status(500).send('Internal Server Error');
  }
});


//.................................................................

app.post('/applications/:id/adminApprove', async (req, res) => {
  try {
    await LeaveApplication.findByIdAndUpdate(req.params.id, {
      adminHodStatus: 'approved'
    });
    res.redirect('/admin/applications');
  } catch (err) {
    res.status(500).send("Server error");
  }
});

app.post('/applications/:id/adminReject', async (req, res) => {
  try {
    await LeaveApplication.findByIdAndUpdate(req.params.id, {
      adminHodStatus: 'rejected'
    });
    res.redirect('/admin/applications');
  } catch (err) {
    res.status(500).send("Server error");
  }
});

// app.get('/adminDashboard', async (req, res) => {
//   try {
//     const apps = await LeaveApplication.find();
//     res.render('adminDashboard', { applications: apps });
//   } catch (err) {
//     res.status(500).send("Internal Server Error");
//   }
// });



// Application View routes
app.get('/:id/view', async (req, res) => {
  try {
    const app = await LeaveApplication.findById(req.params.id);
    if (!app) return res.status(404).send("Application not found");

    res.render('viewLeave', { application: app });
  } catch (err) {
    res.status(500).send("Server error");
  }
});

app.get('/:id/view2', async (req, res) => {
  try {
    const app = await LeaveApplication.findById(req.params.id);
    if (!app) return res.status(404).send("Application not found");

    res.render('viewLeave2', { application: app });
  } catch (err) {
    res.status(500).send("Server error");
  }
});

app.get('/:id/viewAcademicByhod', async (req, res) => {
  try {
    const app = await LeaveAcademic.findById(req.params.id);
    if (!app) return res.status(404).send("Application not found");

    res.render('viewAcademicByHOD', { application: app });
  } catch (err) {
    res.status(500).send("Server error");
  }
});


// Google OAuth
app.get('/auth/google', passport.authenticate('google', { scope: ['profile', 'email'] }));

app.get('/auth/google/callback',
  passport.authenticate('google', { failureRedirect: '/' }),
  (req, res) => res.redirect('/')
);

app.get('/logout', (req, res) => {
  req.logout(() => res.redirect('/'));
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
