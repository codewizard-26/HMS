import type { Room } from "../data";
export function RoomList({ rooms, owner }: { rooms: Room[]; owner: boolean }) {
  return (
    <section>
      <h3>Rooms</h3>
      {rooms.length === 0 ? (
        <p>
          {owner
            ? "Add a property and a room to start managing beds."
            : "The organization owner needs to set up rooms before check-in."}
        </p>
      ) : (
        rooms.map((room) => (
          <article key={room.id}>
            <div>
              <b>Room {room.number}</b>
              <p>{room.property}</p>
            </div>
            <span>
              {room.occupied} / {room.capacity} occupied
            </span>
          </article>
        ))
      )}
    </section>
  );
}
