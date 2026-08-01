const joinRequestService = require('../services/joinRequest.service');
const { paginateItems } = require('../utils/pagination');

const requestToJoin = async (req, res) => {
  const io = req.app.get('io');
  const joinRequest = await joinRequestService.createJoinRequest(
    req.user.id,
    req.params.gameId,
    {
      message: req.body.message,
      spotsRequested: req.body.spotsRequested,
    },
    io
  );

  res.status(201).json({
    success: true,
    message: 'Join request submitted successfully',
    data: joinRequest,
  });
};

const acceptRequest = async (req, res) => {
  const io = req.app.get('io');
  const result = await joinRequestService.acceptJoinRequest(req.user.id, req.params.id, io);

  res.status(200).json({
    success: true,
    message: 'Join request accepted',
    data: result,
  });
};

const declineRequest = async (req, res) => {
  const io = req.app.get('io');
  const result = await joinRequestService.declineJoinRequest(req.user.id, req.params.id, io);

  res.status(200).json({
    success: true,
    message: 'Join request declined',
    data: result,
  });
};

const getHostingGames = async (req, res) => {
  const { page, limit } = req.query;
  const result = await joinRequestService.getHostingGames(req.user.id);
  const { data, pagination } = paginateItems(result.upcoming, page, limit);

  res.status(200).json({
    success: true,
    data,
    pagination,
  });
};

const getJoinedGames = async (req, res) => {
  const { page, limit } = req.query;
  const result = await joinRequestService.getJoinedGames(req.user.id);
  const { data, pagination } = paginateItems(result.upcoming, page, limit);

  res.status(200).json({
    success: true,
    data,
    pagination,
  });
};

const getPastHostedGames = async (req, res) => {
  const { page, limit } = req.query;
  const games = await joinRequestService.getPastHostedGames(req.user.id);
  const { data, pagination } = paginateItems(games, page, limit);

  res.status(200).json({
    success: true,
    data,
    pagination,
  });
};

const getPastJoinedGames = async (req, res) => {
  const { page, limit } = req.query;
  const games = await joinRequestService.getPastJoinedGames(req.user.id);
  const { data, pagination } = paginateItems(games, page, limit);

  res.status(200).json({
    success: true,
    data,
    pagination,
  });
};

const getMyGamesCounts = async (req, res) => {
  const counts = await joinRequestService.getMyGamesCounts(req.user.id);

  res.status(200).json({
    success: true,
    data: counts,
  });
};

module.exports = {
  requestToJoin,
  acceptRequest,
  declineRequest,
  getHostingGames,
  getJoinedGames,
  getPastHostedGames,
  getPastJoinedGames,
  getMyGamesCounts,
};
