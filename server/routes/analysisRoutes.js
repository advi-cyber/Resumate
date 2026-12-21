const express = require('express');
const analysisController = require('../controllers/analysisController');
const { protect } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { analysisSchema } = require('../utils/validators');

const router = express.Router();

router.use(protect);

router.get('/', analysisController.listAnalyses);
router.post('/', validate(analysisSchema), analysisController.createAnalysis);
router.get('/:id', analysisController.getAnalysisById);
router.delete('/:id', analysisController.deleteAnalysis);

module.exports = router;
