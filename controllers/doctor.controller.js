

const getPatients = async (req, res, next) => {
  try {
    res.status(200).json({
      success: true,
      message: 'Doctor patients list endpoint — auth + RBAC working ✅',
      user: req.user,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/doctor/diagnoses/pending
const getPendingDiagnoses = async (req, res, next) => {
  try {
    res.status(200).json({
      success: true,
      message: 'Pending diagnoses endpoint — stub (Week 2)',
      data: [],
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getPatients, getPendingDiagnoses };