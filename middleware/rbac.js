const createError = require('../utils/createError');



const rbac = (....allowedRoles) =>{

    return(req,res,next)=>{

    if (!req.user || !req.user.role) {
      // This is a developer mistake, not a user error
      // Still pass through errorHandler for consistent response format
      return next(createError(500, 'RBAC used without auth middleware. Check route definition.'));
    }

    const isAllowed = allowedRoles.includes(req.user.role);


    if (!isAllowed) {
      // 403 Forbidden = "I know who you are, you just can't do this"
      // Include helpful info in the message (for dev/debugging)
      // In production you might want a more generic message
      return next(
        createError(
          403,
          `Forbidden. This route requires role: [${allowedRoles.join(' | ')}]. ` +
          `Your role is: '${req.user.role}'.`
        )
      );
    }
    next();


    };

};

module.exports = rbac;