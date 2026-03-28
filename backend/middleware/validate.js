const validate = (schema) => (req, res, next) => {
  try {
    const parsed = schema.parse({
      body: req.body,
      query: req.query,
      params: req.params,
    });
    
    // Replace with validated/parsed data
    req.body = parsed.body || req.body;
    req.query = parsed.query || req.query;
    req.params = parsed.params || req.params;
    
    next();
  } catch (err) {
    // Format Zod error to match old express-validator output structure
    const errors = err.errors.map(e => ({
      path: e.path.join('.').replace(/^body\./, ''),
      msg: e.message,
    }));
    return res.status(400).json({ success: false, errors });
  }
};

module.exports = { validate };
