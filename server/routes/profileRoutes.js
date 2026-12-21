const express = require('express');
const profileController = require('../controllers/profileController');
const { protect } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { updateProfileSchema, changePasswordSchema } = require('../utils/validators');

const router = express.Router();

router.use(protect);

router.get('/', profileController.getProfile);
router.put('/', validate(updateProfileSchema), profileController.updateProfile);
router.put('/password', validate(changePasswordSchema), profileController.changePassword);

module.exports = router;
