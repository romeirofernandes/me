// 11 october, when the blog gets a little louder.
export const isBirthday = () => {
  const now = new Date();
  return now.getMonth() === 9 && now.getDate() === 11;
};
