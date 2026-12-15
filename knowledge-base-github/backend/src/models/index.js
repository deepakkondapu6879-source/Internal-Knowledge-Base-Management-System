const { mongoose } = require('../config/db');
const User = require('./User');
const Article = require('./Article');

module.exports = { mongoose, User, Article };
