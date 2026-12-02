import prisma from "../prisma/client.js";

export async function getLocations() {
  return await prisma.location.findMany();
}

export async function createLocation(data) {
  return await prisma.location.create({ data });
}

export async function updateLocation(id, data) {
  return await prisma.location.update({
    where: { id: Number(id) }, 
    data,
  });
}

export async function deleteLocation(id) {
  return await prisma.location.delete({
    where: { id: Number(id) },
  });
}