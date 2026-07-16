const { z } = require('zod');
const { paginationQuerySchema } = require('./common.validation');

const paginationOnlySchema = z.object({
  query: paginationQuerySchema,
});

module.exports = {
  paginationOnlySchema,
};
