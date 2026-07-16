const { z } = require('zod');
const { paginationQuerySchema } = require('./common.validation');

const searchLocationsSchema = z.object({
  query: paginationQuerySchema.extend({
    q: z.string().trim().min(2, 'Search query must be at least 2 characters'),
  }),
});

const reverseGeocodeSchema = z.object({
  query: z
    .object({
      lat: z.coerce.number().min(-90).max(90).optional(),
      lon: z.coerce.number().min(-180).max(180).optional(),
      latitude: z.coerce.number().min(-90).max(90).optional(),
      longitude: z.coerce.number().min(-180).max(180).optional(),
    })
    .superRefine((data, ctx) => {
      const hasLatLon = data.lat !== undefined && data.lon !== undefined;
      const hasLatitudeLongitude =
        data.latitude !== undefined && data.longitude !== undefined;

      if (!hasLatLon && !hasLatitudeLongitude) {
        ctx.addIssue({
          code: 'custom',
          message: 'Provide lat/lon or latitude/longitude query params',
          path: ['lat'],
        });
      }
    }),
});

module.exports = {
  searchLocationsSchema,
  reverseGeocodeSchema,
};
