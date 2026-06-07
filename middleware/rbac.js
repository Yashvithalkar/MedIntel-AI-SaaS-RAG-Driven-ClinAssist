const createError = require('../utils/createError');

const rbac = (...allowedRoles) => {

    return (req, res, next) => {

        if (!req.user || !req.user.role) {
            return next(
                createError(
                    500,
                    'RBAC used without auth middleware. Check route definition.'
                )
            );
        }

        const isAllowed = allowedRoles.includes(req.user.role);

        if (!isAllowed) {
            return next(
                createError(
                    403,
                    `Forbidden. This route requires role: [${allowedRoles.join(' | ')}]. Your role is: '${req.user.role}'.`
                )
            );
        }

        next();
    };
};

module.exports = rbac;