# 🌳 Tree Rotation Visualizer

Tree Rotation Visualizer is an interactive web-based application that helps users understand and visualize **Binary Search Tree (BST) and AVL Tree rotation operations** through animations.

The project demonstrates how different tree balancing techniques work by visually showing rotations like **Left Rotation, Right Rotation, Left-Right Rotation, and Right-Left Rotation**.

This tool is designed to make complex **Data Structures and Algorithms (DSA)** concepts easier to understand through an interactive graphical interface.

---

# 🚀 Features

- 🌲 Interactive Binary Search Tree visualization
- 🔄 Visual representation of tree rotations
- ⬅️ Left Rotation animation
- ➡️ Right Rotation animation
- 🔁 Left-Right Rotation
- 🔁 Right-Left Rotation
- ➕ Insert nodes dynamically
- 🗑️ Delete nodes (if implemented)
- 🎨 Clean and user-friendly interface
- 📚 Helps understand AVL Tree balancing concepts

---

# 🛠️ Technologies Used

## Frontend

- HTML5
- CSS3
- JavaScript

## Concepts Implemented

- Binary Search Tree (BST)
- AVL Tree
- Tree Traversal
- Tree Rotations
- Data Structures & Algorithms

---

# 📂 Project Structure

```text
tree-rotation-visualizer/

│
├── index.html
├── style.css
├── script.js
├── assets/
│
└── README.md
```

---

# ⚙️ Installation & Setup

## 1. Clone the repository

```bash
git clone https://github.com/ankita12365/tree-rotation-visualizer.git
```

## 2. Open project folder

```bash
cd tree-rotation-visualizer
```

## 3. Run the project

Open:

```text
index.html
```

in any modern web browser.

OR run using a local server:

```bash
npx http-server
```

---

# 🧠 How It Works

1. User inserts nodes into the tree
2. The application creates a Binary Search Tree structure
3. Tree imbalance is detected
4. Required rotation operation is performed
5. The updated balanced tree is displayed visually

---

# 🔄 Tree Rotations Explained

## Right Rotation

Used when the left subtree becomes heavier.

Example:

```
        y
       /
      x

After rotation:

       x
        \
         y
```

---

## Left Rotation

Used when the right subtree becomes heavier.

Example:

```
    x
     \
      y

After rotation:

        y
       /
      x
```

---

## Left-Right Rotation

Combination of:
- Left rotation
- Right rotation

Used to balance left-heavy right subtree cases.

---

## Right-Left Rotation

Combination of:
- Right rotation
- Left rotation

Used to balance right-heavy left subtree cases.

---

# 🎯 Learning Objectives

This project helps in understanding:

- How BST works
- Why AVL trees require balancing
- How rotations maintain tree height
- How DSA concepts are applied visually

---

# 🔮 Future Improvements

- Add AVL tree automatic balancing
- Add step-by-step rotation explanation
- Add traversal visualization
- Add animation speed controls
- Add graph export feature
- Add support for Red-Black Trees

---

# 👩‍💻 Developer

**Ankita Nitin Chavan**

GitHub:  
https://github.com/ankita12365

---

⭐ If you find this project useful, consider giving it a star!
