export default (app) => {
  app.post('/prompt', (req, res) => {
    res.send('Express working');
  });
}
