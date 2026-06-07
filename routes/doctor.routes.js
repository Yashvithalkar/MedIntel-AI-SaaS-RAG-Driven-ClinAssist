const experss = require('express');
const rbac = require('../middleware/rbac');
const router = experss.Router();

const auth = require('../middleware/auth');
// const rbac = require('../middleware/rbac');
const doctorController = require('../controllers/doctor.controller');



router.use(auth);
router.use(rbac('doctor','admin'));

router.get("/patients",doctorController.getPatients);

router.get('/diagnoses/pending',doctorController.getPatients);

router.put("/diagnoses/:id/review",(req,res)=>{
      res.status(200).json({
    success: true,
    message: `Doctor review for diagnosis ${req.params.id} — coming in Week 2`,
  });

})

module.exports = router  ;
