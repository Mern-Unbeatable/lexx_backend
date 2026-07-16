const splitFullName = (fullName) => {
  const trimmed = fullName.trim();
  const parts = trimmed.split(/\s+/);

  if (parts.length === 1) {
    return { firstName: parts[0], lastName: '' };
  }

  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(' '),
  };
};

const formatUserName = (user) => {
  const lastInitial = user.lastName ? ` ${user.lastName.charAt(0)}.` : '';
  return `${user.firstName}${lastInitial}`;
};

module.exports = { splitFullName, formatUserName };
