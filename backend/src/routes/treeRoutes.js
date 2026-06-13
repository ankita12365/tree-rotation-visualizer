const express = require('express');
const router = express.Router();

const AVL = require('../trees/AVL');
const BTree = require('../trees/BTree'); 

// ✅ CREATE OBJECTS
const trees = {
    avl: new AVL(),
    btree: new BTree(2)   // degree 2
};

// ✅ INSERT ROUTE
router.post('/:type/insert', (req, res) => {
    try {
        const { type } = req.params;
        const { value } = req.body;

        const tree = trees[type];

        // ❌ Invalid tree type
        if (!tree) {
            return res.status(400).json({ error: 'Invalid tree type' });
        }

        // ❌ Invalid value
        if (value === undefined || isNaN(value)) {
            return res.status(400).json({ error: 'Invalid number input' });
        }

        // ✅ Insert
        tree.insert(Number(value));

        // ✅ Send updated tree
        res.json(tree.getTree());

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;