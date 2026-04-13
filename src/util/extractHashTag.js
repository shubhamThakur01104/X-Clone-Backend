export const extractHashtags = (description) => {
  const hashtags = description.match(/#\w+/g) || [];
  return hashtags.map((h) => h.toLowerCase());
};
