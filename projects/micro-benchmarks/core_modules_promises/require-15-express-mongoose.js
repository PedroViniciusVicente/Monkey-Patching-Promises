const express = require('express'); // https://expressjs.com/en/guide/routing.html
const mongoose = require('mongoose'); // https://mongoosejs.com/docs/api/model.html#Model.findOne()

(async () => {
    await mongoose.connect('mongodb://127.0.0.1:27017/benchmark'); // [returns promise: mongoose.connect]

    const Item = mongoose.model('Item', new mongoose.Schema({ iid: String, name: String }));
    await Item.create({ iid: '1', name: 'Test item' }); // [returns promise: Item.create]

    const app = express();

    app.get('/item/:iid', async function get(req, res) {
        const item = await Item.findOne({ iid: req.params.iid }); // [returns promise: Item.findOne]
        res.send(item);
    });

    const server = app.listen(3000);
    const res = await fetch('http://localhost:3000/item/1');
    console.log(await res.json());

    server.close();
    await mongoose.disconnect();
})();
