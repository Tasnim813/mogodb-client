const express = require('express')
const cors = require('cors');
const app = express()
const port = process.env.PORT || 3000;
const { MongoClient, ServerApiVersion, ObjectId, } = require('mongodb');
app.use(cors())
app.use(express.json())
require('dotenv').config()
const admin = require("firebase-admin");
const serviceAccount = require("./servise.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});


const uri = `mongodb+srv://${process.env.DB_USERNAME}:${process.env.DB_PASSWORD}@cluster0.6t2ckxo.mongodb.net/?appName=Cluster0`;

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

const middleware = (req, res, next) => {
  const authorization = req.headers.authorization
  const token = authorization.split(' ')[1]
  console.log(token)
  next()

}

const verifyToken = async (req, res, next) => {
  const authorization = req.headers.authorization;

  if (!authorization) {
    return res.status(401).send({
      message: "unauthorized access. Token not found!",
    });
  }

  const token = authorization.split(" ")[1];
  try {
    await admin.auth().verifyIdToken(token);

    next();
  } catch (error) {
    res.status(401).send({
      message: "unauthorized access.",
    });
  }
};
async function run() {
  try {


    await client.connect();

    const db = client.db('modal-db')
    const modalCollection = db.collection('modals')
    const downloadCollection = db.collection('downloads')

    // find
    // findOne
    app.get('/modals', async (req, res) => {
      const result = await modalCollection.find().toArray()

      res.send(result)
    })

    // update
    app.get('/modals/:id', verifyToken, async (req, res) => {

      const { id } = req.params
      console.log(id)
      const query = { _id: new ObjectId(id) }
      const result = await modalCollection.findOne(query)
      res.send({
        result,
        success: true,
      })
    })

    app.get('/mymodal', verifyToken, async (req, res) => {
      const email = req.query.email
      const result = await modalCollection.find({
        created_by: email
      }).toArray()
      res.send(result)
    })



    app.post("/downloads/:id", async (req, res) => {
      const data = req.body
      const id = req.params.id
      //downloads collection...
      const result = await downloadCollection.insertOne(data)



      //downloads counted 
      const filter = { _id: new ObjectId(id) }
      const update = {
        $inc: {

          downloads: 1
        }
      }
      const downloadCounted = await modalCollection.updateOne(filter, update)
      res.send({ result, downloadCounted })
    })



    app.get('/download', verifyToken, async (req, res) => {
      const email = req.query.email
      const result = await downloadCollection.find({ downloaded_by: email }).toArray()
      res.send(result)
    })
    // post method
    // insertone
    // insertmany
    app.post('/modals', async (req, res) => {
      const data = req.body
      console.log(data)
      const result = await modalCollection.insertOne(data)
      res.send(result)

    })

    // put
    // updateOne
    // updateMany

    app.put('/modals/:id', async (req, res) => {
      const { id } = req.params
      const data = req.body;
      const query = { _id: new ObjectId(id) }
      const filter = query
      const update = {
        $set: data
      }
      const result = await modalCollection.updateOne(filter, update)

      res.send(result)
    })
    // delete
    // deleteOne
    // deleteMany
    app.delete('/modals/:id', async (req, res) => {
      const { id } = req.params
      const query = { _id: new ObjectId(id) }
      const result = await modalCollection.deleteOne(query)
      res.send(result)
    })

    // latest 6 data
    // get
    // find
    app.get('/latest-modals', async (req, res) => {
      const result = await modalCollection.find().sort({
        created_at: 'asc'
      }).limit(6).toArray()
      console.log(result)
      res.send(result)
    })

    app.get('/search', async (req, res) => {
      const search = req.query.search
      const result = await modalCollection.find({ name:{$regex:search, $options: 'i'}}).toArray()
      res.send(result)
    })

    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {

    // await client.close();
  }
}
run().catch(console.dir);

app.get('/', (req, res) => {
  res.send('srver is running fine')
})
app.get('/hello', (req, res) => {
  res.send('hellow how are you')
})

app.listen(port, () => {
  console.log(`server is listening on port ${port}`)
})