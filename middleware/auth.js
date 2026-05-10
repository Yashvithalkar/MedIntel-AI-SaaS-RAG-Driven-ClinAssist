
 const jwt = require('jsonwebtoken');
 const createError = require('../utils/createError');

 
 const auth = (req,res,next) => {

  const token = req.cookies?.token ;

  if(!token){
    return next(createError(401,'Access denied. No token found. Please log in.'));
  }

  try{
 
     const decoded =  jwt.verify(token,process.env.JWT_SECRET)   ;
    
     req.user = {
      id:   decoded.id,    // UUID from users table
      role: decoded.role,  // 'patient' | 'doctor' | 'admin'
    };


     next();

  } catch(err){
    return next(err);
  }


 };

 module.exports =auth ;  