const express = require("express");
const router = express.Router();

const auth = require("../middleware/auth");
const rbac = require("../middleware/rbac");
const patientController = require("../controllers/patient.controller");

router.use(auth);
router.use(rbac("patient"));

router.get("/profile", patientController.getProfile);
router.get("/diagnoses", patientController.getDiagnoses);

router.post("/diagnoses", (req, res) => {
  res.status(200).json({
    success: true,
    message: "AI diagnosis — coming in Week 3 🔥",
  });
});

module.exports = router;