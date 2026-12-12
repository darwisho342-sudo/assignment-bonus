export default {
  transform(_document, json) {
    json.id = json._id.toString();
    delete json._id;
    delete json.__v;
    return json;
  }
};
