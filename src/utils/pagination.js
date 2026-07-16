const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;

const getPaginationParams = (query = {}) => {
  const page = Math.max(1, Number(query.page) || DEFAULT_PAGE);
  const limit = Math.min(MAX_LIMIT, Math.max(1, Number(query.limit) || DEFAULT_LIMIT));

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
};

const buildPagination = (totalItems, page, limit) => {
  const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / limit);

  return {
    currentPage: page,
    totalPages,
    limit,
    totalItems,
    hasPrevious: page > 1 && totalPages > 0,
    hasNext: totalPages > 0 && page < totalPages,
  };
};

const paginateItems = (items, page, limit) => {
  const list = Array.isArray(items) ? items : [];
  const { page: safePage, limit: safeLimit, skip } = getPaginationParams({ page, limit });
  const data = list.slice(skip, skip + safeLimit);

  return {
    data,
    pagination: buildPagination(list.length, safePage, safeLimit),
  };
};

module.exports = {
  DEFAULT_PAGE,
  DEFAULT_LIMIT,
  MAX_LIMIT,
  getPaginationParams,
  buildPagination,
  paginateItems,
};
