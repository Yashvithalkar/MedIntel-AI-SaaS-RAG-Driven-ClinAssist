const getProfile = async (req, res, next) => {
  try {
    res.status(200).json({
      success: true,
      message: "Patient profile endpoint — auth + RBAC working ✅",
      user: req.user, // shows what auth middleware decoded from JWT
    });
  } catch (err) {
    next(err);
  }
};

const getDiagnoses = async(req,res,next) = async (req,res,next) => {


  try {
    res.status(200).json({
      success: true,
      message: 'Patient diagnoses endpoint — stub (Week 2)',
      data: [],
    });
  } catch (err) {
    next(err);
  }

}

module.exports = {getProfile,getDiagnoses};