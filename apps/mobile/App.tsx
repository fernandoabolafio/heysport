import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';

import { Atom, Result, useAtom, useAtomValue } from "@effect-atom/atom-react"
import { Cause, Effect, Schema } from "effect"

const User = Schema.Struct({
  id: Schema.String,
  name: Schema.String,
  email: Schema.String,
})

type User = Schema.Schema.Type<typeof User>

class Users extends Effect.Service<Users>()("app/Users", {
  effect: Effect.gen(function* () {
    const getAll = Effect.gen(function* () {
      const json = yield* Effect.tryPromise({
        try: () => fetch("http://localhost:3001/api/users").then((res) => res.json()),
        catch: (error) => Effect.die(error),
      })
      const users = yield* Schema.decodeUnknown(Schema.Array(User))(json.data)
      return users
    })
    return { getAll } as const
  }),
}) {}

// Create a AtomRuntime from a Layer
const runtimeAtom: Atom.AtomRuntime<Users, never> = Atom.runtime(Users.Default)
// sdas
console.log(runtimeAtom)
// You can then use the AtomRuntime to make Atom's that use the services from the Layer
export const usersAtom = runtimeAtom.atom(
  Effect.gen(function* () {
    const users = yield* Users
    return yield* users.getAll
  }),
)

export default function App() {
  // Example usage of shared types
  const result = useAtomValue(usersAtom)

  return Result.match(result, {
    onInitial: () => <Text>Loading...</Text>,
    onFailure: (error) => <Text>Error: {Cause.pretty(error.cause)}</Text>,
    onSuccess: (success) => (
      <View style={styles.container}>
        <Text style={styles.title}>Welcome to HeySport!</Text>
        {success.value &&  (
          <View style={styles.container}>
            <Text >Users:</Text>
            {success.value.map((user: User) => (
              <View key={user.id} >
                <Text >{user.name}</Text>
                <Text >{user.email}</Text>
              </View>
            ))}
          </View>
        )}
        <StatusBar style="auto" />
      </View>
    ),
  })
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
  },
});
