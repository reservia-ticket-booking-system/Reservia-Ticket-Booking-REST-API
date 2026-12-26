import { Field } from './decorators/field.decorator.js';
import { pickFields } from './pick-fields.js';

class Person {
  @Field()
  id: number;

  @Field()
  name: string;
}

class PersonWithEmail extends Person {
  @Field()
  email: string;
}

class Show {
  @Field()
  title: string;

  @Field({ of: () => Person, nullable: true })
  owner: Person | null;

  @Field({ of: () => Person, isArray: true })
  guests: Person[];

  @Field()
  startsAt: Date;
}

class ShowForStaff extends Show {
  @Field({ of: () => PersonWithEmail, nullable: true })
  declare owner: PersonWithEmail | null;
}

describe('pickFields', () => {
  const person = { id: 1, name: 'Rahim', email: 'r@x.test', password: 'p' };
  const startsAt = new Date();
  const show = {
    title: 'Play',
    owner: person,
    guests: [person],
    startsAt,
    secret: 1,
  };

  it('keeps only the listed fields, also in nested rows', () => {
    expect(pickFields(Show, show)).toEqual({
      title: 'Play',
      owner: { id: 1, name: 'Rahim' },
      guests: [{ id: 1, name: 'Rahim' }],
      startsAt,
    });
  });

  it('lets a child class show more without changing its parent', () => {
    expect(pickFields(ShowForStaff, [show])).toEqual([
      {
        title: 'Play',
        owner: { id: 1, name: 'Rahim', email: 'r@x.test' },
        guests: [{ id: 1, name: 'Rahim' }],
        startsAt,
      },
    ]);
    expect(pickFields(Show, show)).toHaveProperty('owner', {
      id: 1,
      name: 'Rahim',
    });
  });

  it('leaves null as null and a missing value out of the JSON', () => {
    const picked = pickFields(Show, { title: 'Play', owner: null });
    expect(JSON.parse(JSON.stringify(picked))).toEqual({
      title: 'Play',
      owner: null,
    });
  });
});
