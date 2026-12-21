const express = require('express');
const resumeController = require('../controllers/resumeController');
const { protect } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { resumePayloadSchema, resumeUpdateSchema } = require('../utils/validators');

const router = express.Router();

router.use(protect);

router.get('/', resumeController.listResumes);
router.post('/', validate(resumePayloadSchema), resumeController.createResume);
router.get('/:id', resumeController.getResumeById);
router.put('/:id', validate(resumeUpdateSchema), resumeController.updateResume);
router.delete('/:id', resumeController.deleteResume);
router.post('/:id/duplicate', resumeController.duplicateResume);

module.exports = router;
