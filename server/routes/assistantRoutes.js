const express = require('express');
const assistantController = require('../controllers/assistantController');
const { protect } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { assistantImproveSchema, assistantSummarySchema } = require('../utils/validators');

const router = express.Router();

router.use(protect);

router.get('/status', assistantController.status);
router.post('/improve', validate(assistantImproveSchema), assistantController.improve);
router.post('/summary', validate(assistantSummarySchema), assistantController.summary);

module.exports = router;
